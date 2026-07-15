"""
LangGraph orchestrator.

Flow:
  sedentarity_node → postprandial_node → stress_sleep_node
        └──────────────────────────────────────┘
                           ↓ (si triggered_conditions non vide)
                  generate_messages_node
                           ↓
                          END

Chaque nœud de détection lit l'état, vérifie sa condition, et si déclenchée
ajoute son identifiant dans triggered_conditions + enrichit condition_context.

generate_messages_node appelle le LLM une seule fois avec tous les contextes
pour produire des messages personnalisés en français.
"""
from datetime import datetime

from langchain_mistralai import ChatMistralAI
from langgraph.graph import StateGraph, END

from agents.state import GraphState
from agents.nodes.sedentarity import sedentarity_node
from agents.nodes.postprandial import postprandial_node
from agents.nodes.stress_sleep import stress_sleep_node
from config import settings
import services.state_store as state_store

llm = (
    ChatMistralAI(model="mistral-large-latest", api_key=settings.mistral_api_key)
    if settings.mistral_api_key
    else None
)

# ─── Prompt templates per condition ─────────────────────────────────────────

_PROMPTS: dict[str, str] = {
    "SEDENTARITY": (
        "L'utilisateur est inactif depuis {sedentarity_duration_min} minutes. "
        "Génère une notification courte et bienveillante (2-3 phrases maximum) pour "
        "le motiver à faire une micro-activation physique. "
        "Explique brièvement que les GLUT4 se sont retirés de la membrane et qu'une "
        "simple marche de 2 min ou 10 flexions suffisent à les remettre en surface via l'AMPK. "
        "Termine par une action concrète formulée en une phrase."
    ),
    "POSTPRANDIAL": (
        "L'utilisateur n'a pas bougé {time_since_meal_min} minutes après son repas. "
        "Génère une notification urgente mais bienveillante (2-3 phrases maximum). "
        "Explique que rester assis force le pancréas à produire plus d'insuline, ce qui "
        "use les récepteurs au fil du temps. "
        "Propose une Marche Thermique de 15 min en précisant qu'elle divise par deux "
        "le besoin en insuline du corps maintenant."
    ),
    "STRESS": (
        "Signaux de stress détectés aujourd'hui : {stress_signals_text}. "
        "Génère une notification empathique (2-3 phrases maximum). "
        "Explique que le cortisol élevé bloque les récepteurs à l'insuline en mode survie. "
        "Recommande d'adapter le budget glucides : privilégier les fibres et éviter le sucre "
        "aujourd'hui pour ne pas saturer le sang."
    ),
}

_ACTIONS: dict[str, str] = {
    "SEDENTARITY": "2 min de marche ou 10 flexions maintenant",
    "POSTPRANDIAL": "15 min de marche légère — fais-le maintenant",
    "STRESS": "Privilégie les fibres aujourd'hui, évite le sucre ajouté",
}

_URGENCY: dict[str, str] = {
    "SEDENTARITY": "medium",
    "POSTPRANDIAL": "high",
    "STRESS": "medium",
}


# ─── generate_messages node ──────────────────────────────────────────────────

async def generate_messages_node(state: GraphState) -> dict:
    triggered = state.get("triggered_conditions", [])
    if not triggered:
        return {}

    ctx = state.get("condition_context", {})
    alerts: list[dict] = []

    for condition in triggered:
        template = _PROMPTS.get(condition, "")
        if not template:
            continue

        # Build format kwargs — stress_signals needs special handling
        fmt_kwargs = dict(ctx)
        if condition == "STRESS":
            fmt_kwargs["stress_signals_text"] = ", ".join(ctx.get("stress_signals", []))

        try:
            prompt = template.format(**fmt_kwargs)
            if llm:
                response = await llm.ainvoke([{"role": "user", "content": prompt}])
                message = response.content
            else:
                message = f"Alerte {condition} detectee. {_ACTIONS.get(condition, '')}."
        except Exception:
            message = f"Alerte {condition} déclenchée."

        alerts.append(
            {
                "type": condition,
                "message": message,
                "action": _ACTIONS.get(condition, ""),
                "urgency": _URGENCY.get(condition, "medium"),
                "timestamp": datetime.now().isoformat(),
            }
        )

    return {"alerts": alerts}


# ─── Conditional router ───────────────────────────────────────────────────────

def _should_generate(state: GraphState) -> str:
    return "generate_messages" if state.get("triggered_conditions") else END


# ─── Graph assembly ───────────────────────────────────────────────────────────

_workflow = StateGraph(GraphState)
_workflow.add_node("sedentarity", sedentarity_node)
_workflow.add_node("postprandial", postprandial_node)
_workflow.add_node("stress", stress_sleep_node)
_workflow.add_node("generate_messages", generate_messages_node)

_workflow.set_entry_point("sedentarity")
_workflow.add_edge("sedentarity", "postprandial")
_workflow.add_edge("postprandial", "stress")
_workflow.add_conditional_edges(
    "stress",
    _should_generate,
    {"generate_messages": "generate_messages", END: END},
)
_workflow.add_edge("generate_messages", END)

compiled_graph = _workflow.compile()


# ─── Main entry called by the scheduler ──────────────────────────────────────

async def process_user(user_id: str) -> None:
    """
    Fetch Fitbit data for user_id, run the detection graph,
    and push any resulting alerts to the user's SSE queue.
    """
    tokens = state_store.get_fitbit_tokens(user_id)
    if not tokens:
        return

    from services.fitbit_client import FitbitClient

    client = FitbitClient(tokens)
    fitbit_data = await client.get_snapshot()

    # Persist updated snapshot (also updates last_movement_at if steps increased)
    from models.schemas import FitbitSnapshot
    state_store.update_fitbit_snapshot(user_id, FitbitSnapshot(**fitbit_data))

    # Update tokens in case they were refreshed during the API calls
    state_store.save_fitbit_tokens(user_id, client.tokens)

    user_state = state_store.get_user_state(user_id)

    initial_state: GraphState = {
        "user_id": user_id,
        "fitbit_data": fitbit_data,
        "user_state_data": {
            "user_id": user_state.user_id,
            "last_movement_at": user_state.last_movement_at.isoformat() if user_state.last_movement_at else None,
            "last_meal_at": user_state.last_meal_at.isoformat() if user_state.last_meal_at else None,
            "last_alerts_at": {
                k: v.isoformat() for k, v in user_state.last_alerts_at.items()
            },
        },
        "triggered_conditions": [],
        "condition_context": {},
        "alerts": [],
    }

    result = await compiled_graph.ainvoke(initial_state)

    for alert in result.get("alerts", []):
        await state_store.push_alert(user_id, alert)
        state_store.record_alert_sent(user_id, alert["type"])


async def process_user_with_snapshot(user_id: str, snapshot) -> None:
    """
    Appelé par le router /wearable/snapshot (app mobile).
    Reçoit un snapshot déjà disponible — pas besoin d'appeler Fitbit.
    """
    fitbit_data = snapshot.model_dump(mode="json")
    user_state = state_store.get_user_state(user_id)

    initial_state: GraphState = {
        "user_id": user_id,
        "fitbit_data": fitbit_data,
        "user_state_data": {
            "user_id": user_state.user_id,
            "last_movement_at": user_state.last_movement_at.isoformat() if user_state.last_movement_at else None,
            "last_meal_at": user_state.last_meal_at.isoformat() if user_state.last_meal_at else None,
            "last_alerts_at": {
                k: v.isoformat() for k, v in user_state.last_alerts_at.items()
            },
        },
        "triggered_conditions": [],
        "condition_context": {},
        "alerts": [],
    }

    result = await compiled_graph.ainvoke(initial_state)

    for alert in result.get("alerts", []):
        await state_store.push_alert(user_id, alert)
        state_store.record_alert_sent(user_id, alert["type"])
