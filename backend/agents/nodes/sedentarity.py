"""
Node 1 — Sédentarité

Détecte si l'utilisateur est inactif depuis > 90 min.
Si oui, ajoute "SEDENTARITY" aux triggered_conditions.

Mécanisme ciblé : internalisation des GLUT4 → cellules étanches au glucose.
Solution : micro-activation (AMPK) via 2 min de marche ou 10 flexions.
"""
from datetime import datetime, timedelta

from agents.state import GraphState

INACTIVITY_THRESHOLD = timedelta(minutes=90)
ALERT_COOLDOWN = timedelta(hours=2)


async def sedentarity_node(state: GraphState) -> dict:
    user = state["user_state_data"]
    now = datetime.now()

    last_movement_raw = user.get("last_movement_at")
    if not last_movement_raw:
        return {}

    last_movement = datetime.fromisoformat(last_movement_raw)
    inactive_duration = now - last_movement

    if inactive_duration < INACTIVITY_THRESHOLD:
        return {}

    # Cooldown: don't re-alert within 2 hours
    last_alert_raw = user.get("last_alerts_at", {}).get("SEDENTARITY")
    if last_alert_raw:
        if (now - datetime.fromisoformat(last_alert_raw)) < ALERT_COOLDOWN:
            return {}

    triggered = list(state.get("triggered_conditions", []))
    triggered.append("SEDENTARITY")

    context = dict(state.get("condition_context", {}))
    context["sedentarity_duration_min"] = int(inactive_duration.total_seconds() / 60)

    return {"triggered_conditions": triggered, "condition_context": context}
