"""
Assistant nutritionnel LangGraph avec Human-in-the-Loop (HITL).

Flow:
  classify → (sensible?) ask_escalation → [interrupt: décision user]
                               ↓ oui → wait_for_doctor → [interrupt: réponse médecin] → END
                               ↓ non → respond_ai → END
           → (normal) respond_ai → END

Les interrupts pausent le graph et persistent l'état via MemorySaver.
La reprise se fait via Command(resume=value).
"""

from typing import TypedDict, Annotated, Optional

from langchain_core.messages import BaseMessage, AIMessage, HumanMessage, SystemMessage
from langchain_mistralai import ChatMistralAI
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.types import interrupt

from config import settings

llm = (
    ChatMistralAI(model="mistral-large-latest", api_key=settings.mistral_api_key)
    if settings.mistral_api_key
    else None
)


_SYSTEM_PROMPT = """Tu es GlycéO, un assistant nutritionnel spécialisé dans la gestion du diabète de type 2 et de la résistance à l'insuline.

Ton rôle est d'aider les patients diabétiques de type 2 à :
- Faire des choix alimentaires adaptés (index glycémique, fibres, protéines, graisses saines)
- Comprendre l'impact des repas sur la glycémie
- Gérer les 3 facteurs clés de la résistance à l'insuline :
  1. Sédentarité (inactivité > 90 min → retrait des GLUT4)
  2. Post-prandial (rester immobile après un repas → surcharge pancréatique)
  3. Stress/sommeil (cortisol élevé → blocage des récepteurs insuline)

Directives :
- Réponds toujours en français, de façon bienveillante et accessible
- Sois précis mais concis (3-5 phrases maximum sauf si une explication détaillée est nécessaire)
- Donne des conseils pratiques et actionnables
- Ne remplace jamais un médecin"""


_CLASSIFY_PROMPT = """Tu es un classificateur médical. Analyse la question suivante.

Une question est SENSIBLE si elle concerne :
- Des symptômes inquiétants (douleurs, malaises, nausées, fatigue extrême)
- Des modifications de traitement ou de médicaments (doses d'insuline, changement de prescription)
- Des valeurs de glycémie extrêmes (< 0,70 g/L ou > 3,0 g/L)
- Des complications du diabète (plaies, vision floue, neuropathie)
- Des urgences médicales potentielles
- Des interactions médicamenteuses

Une question est NORMALE si elle concerne :
- Des conseils alimentaires généraux (index glycémique, fibres, recettes)
- L'activité physique et son impact général sur la glycémie
- Des questions d'information sur le diabète
- La gestion du stress et du sommeil de façon générale

Question : {question}

Réponds UNIQUEMENT par "SENSIBLE" ou "NORMAL"."""


class AssistantState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]
    is_sensitive: bool
    escalation_confirmed: Optional[bool]
    doctor_response: Optional[str]


def _is_sensitive_demo(question: str) -> bool:
    keywords = [
        "insuline",
        "dose",
        "traitement",
        "medicament",
        "douleur",
        "malaise",
        "vomis",
        "plaie",
        "vision",
        "3,0",
        "3.0",
        "0,70",
        "0.70",
        "hypo",
        "hyper",
    ]
    lower_question = question.lower()
    return any(keyword in lower_question for keyword in keywords)


def _demo_reply(question: str) -> str:
    lower_question = question.lower()
    if "riz" in lower_question:
        return (
            "En mode demonstration, je te conseille de garder une portion moderee de riz "
            "et de l'accompagner de legumes riches en fibres et d'une source de proteines. "
            "Apres le repas, une marche de 10 a 15 minutes aide souvent a limiter le pic glycemique. "
            "Surveille ta glycemie si ce repas est nouveau pour toi."
        )
    if "marche" in lower_question or "sport" in lower_question or "activite" in lower_question:
        return (
            "En mode demonstration, une activite douce et reguliere est utile pour ameliorer "
            "la sensibilite a l'insuline. Commence par 10 a 15 minutes de marche apres les repas, "
            "puis augmente progressivement selon ta tolerance. Evite l'effort intense si ta glycemie "
            "est tres basse ou tres elevee."
        )
    return (
        "En mode demonstration, je peux donner un conseil nutritionnel general mais je ne remplace pas "
        "un professionnel de sante. Pour stabiliser la glycemie, privilegie les fibres, les proteines, "
        "les portions regulieres et une courte marche apres les repas. Si les valeurs sont inhabituelles "
        "ou si tu as des symptomes, contacte ton medecin."
    )


# ─── Nodes ───────────────────────────────────────────────────────────────────

async def classify_node(state: AssistantState) -> dict:
    last_msg = state["messages"][-1].content
    if llm:
        response = await llm.ainvoke([
            {"role": "user", "content": _CLASSIFY_PROMPT.format(question=last_msg)}
        ])
        is_sensitive = "SENSIBLE" in response.content.strip().upper()
    else:
        is_sensitive = _is_sensitive_demo(str(last_msg))
    # Reset escalation state for each new question
    return {
        "is_sensitive": is_sensitive,
        "escalation_confirmed": None,
        "doctor_response": None,
    }


async def respond_ai_node(state: AssistantState) -> dict:
    if llm:
        lc_messages = [SystemMessage(content=_SYSTEM_PROMPT)] + list(state["messages"])
        response = await llm.ainvoke(lc_messages)
        return {"messages": [AIMessage(content=response.content)]}

    last_msg = str(state["messages"][-1].content)
    return {"messages": [AIMessage(content=_demo_reply(last_msg))]}


async def ask_escalation_node(state: AssistantState) -> dict:
    """
    Construit le message d'escalade et interrompt le graph pour attendre la décision user.
    À la reprise, interrupt() retourne la valeur passée à Command(resume=...).
    """
    last_question = state["messages"][-1].content
    short_q = last_question[:120] + ("..." if len(last_question) > 120 else "")

    escalation_prompt = (
        f"Pour cette question — « {short_q} » — je dois vous orienter vers votre médecin "
        f"car elle dépasse mon rôle d'assistant nutritionnel.\n\n"
        f"Souhaitez-vous que j'alerte votre médecin pour obtenir une réponse médicale adaptée ?"
    )

    # Pause le graph. Reprend quand Command(resume=True/False) est envoyé.
    decision = interrupt({"type": "escalation", "prompt": escalation_prompt})

    return {"escalation_confirmed": bool(decision)}


async def wait_for_doctor_node(state: AssistantState) -> dict:
    """
    Pause le graph en attendant la réponse du médecin.
    Reprend quand Command(resume=doctor_response_text) est envoyé.
    """
    doctor_answer = interrupt({"type": "waiting_doctor"})

    reply = (
        f"Votre médecin a répondu à votre question :\n\n"
        f"{doctor_answer}\n\n"
        f"_Si vous avez d'autres questions nutritionnelles, n'hésitez pas._"
    )
    return {
        "messages": [AIMessage(content=reply)],
        "doctor_response": str(doctor_answer),
    }


# ─── Routing ─────────────────────────────────────────────────────────────────

def route_after_classify(state: AssistantState) -> str:
    return "ask_escalation" if state.get("is_sensitive") else "respond_ai"


def route_after_escalation(state: AssistantState) -> str:
    return "wait_for_doctor" if state.get("escalation_confirmed") else "respond_ai"


# ─── Graph ───────────────────────────────────────────────────────────────────

checkpointer = MemorySaver()

_wf = StateGraph(AssistantState)
_wf.add_node("classify", classify_node)
_wf.add_node("respond_ai", respond_ai_node)
_wf.add_node("ask_escalation", ask_escalation_node)
_wf.add_node("wait_for_doctor", wait_for_doctor_node)

_wf.set_entry_point("classify")
_wf.add_conditional_edges(
    "classify",
    route_after_classify,
    {"ask_escalation": "ask_escalation", "respond_ai": "respond_ai"},
)
_wf.add_conditional_edges(
    "ask_escalation",
    route_after_escalation,
    {"wait_for_doctor": "wait_for_doctor", "respond_ai": "respond_ai"},
)
_wf.add_edge("respond_ai", END)
_wf.add_edge("wait_for_doctor", END)

assistant_graph = _wf.compile(checkpointer=checkpointer)


# ─── Helpers ─────────────────────────────────────────────────────────────────

def _get_interrupt_value(state_snapshot) -> Optional[dict]:
    """Extrait la valeur de l'interrupt depuis un StateSnapshot pausé."""
    for task in state_snapshot.tasks:
        if hasattr(task, "interrupts") and task.interrupts:
            return task.interrupts[0].value
    return None


async def get_thread_info(thread_id: str) -> dict:
    """Retourne le statut courant d'un thread et les infos associées."""
    config = {"configurable": {"thread_id": thread_id}}
    state = await assistant_graph.aget_state(config)

    if not state or not state.values:
        return {"status": "not_found"}

    interrupt_val = _get_interrupt_value(state)

    if interrupt_val:
        if interrupt_val["type"] == "escalation":
            return {
                "status": "awaiting_escalation",
                "escalation_prompt": interrupt_val.get("prompt"),
            }
        if interrupt_val["type"] == "waiting_doctor":
            return {"status": "awaiting_doctor"}

    # Graph terminé — retourner le dernier message IA
    messages = state.values.get("messages", [])
    last_ai_content = next(
        (m.content for m in reversed(messages) if isinstance(m, AIMessage)),
        None,
    )

    return {
        "status": "active",
        "last_reply": last_ai_content,
        "doctor_response": state.values.get("doctor_response"),
    }
