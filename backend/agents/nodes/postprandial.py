"""
Node 2 — Gestion Post-Prandiale

Détecte si l'utilisateur reste inactif dans les 20 min qui suivent un repas.
Si oui, ajoute "POSTPRANDIAL" aux triggered_conditions.

Mécanisme ciblé : hyperinsulinémie répétée → désensibilisation des récepteurs.
Solution : Marche Thermique de 15 min pour diviser par 2 le besoin en insuline.
"""
from datetime import datetime, timedelta

from agents.state import GraphState

POSTPRANDIAL_WINDOW = timedelta(minutes=20)
MIN_INACTIVITY_AFTER_MEAL = timedelta(minutes=10)
ALERT_COOLDOWN = timedelta(hours=4)


async def postprandial_node(state: GraphState) -> dict:
    user = state["user_state_data"]
    now = datetime.now()

    last_meal_raw = user.get("last_meal_at")
    if not last_meal_raw:
        return {}

    last_meal = datetime.fromisoformat(last_meal_raw)
    time_since_meal = now - last_meal

    # Only act within the 20-min post-prandial window
    if time_since_meal > POSTPRANDIAL_WINDOW or time_since_meal.total_seconds() < 0:
        return {}

    # Check if user has been inactive since the meal
    last_movement_raw = user.get("last_movement_at")
    if last_movement_raw:
        last_movement = datetime.fromisoformat(last_movement_raw)
        if last_movement >= last_meal:
            # User moved after the meal — no alert
            return {}

    # No movement recorded after meal — check minimum inactivity threshold
    if time_since_meal < MIN_INACTIVITY_AFTER_MEAL:
        return {}

    # Cooldown
    last_alert_raw = user.get("last_alerts_at", {}).get("POSTPRANDIAL")
    if last_alert_raw:
        if (now - datetime.fromisoformat(last_alert_raw)) < ALERT_COOLDOWN:
            return {}

    triggered = list(state.get("triggered_conditions", []))
    triggered.append("POSTPRANDIAL")

    context = dict(state.get("condition_context", {}))
    context["time_since_meal_min"] = int(time_since_meal.total_seconds() / 60)

    return {"triggered_conditions": triggered, "condition_context": context}
