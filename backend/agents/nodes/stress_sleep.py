"""
Node 3 — Stress & Sommeil

Analyse la VRC (HRV), le BPM au repos et la SpO2/qualité du sommeil.
Si au moins 2 signaux sont dégradés, ajoute "STRESS" aux triggered_conditions.

Mécanisme ciblé : cortisol chronique → blocage des récepteurs à l'insuline.
Solution : ajuster le budget glucides (fibres, éviter le sucre).
"""
from datetime import datetime, timedelta

from agents.state import GraphState

HRV_LOW_THRESHOLD = 20.0    # RMSSD < 20 ms → stress élevé
BPM_HIGH_THRESHOLD = 80     # BPM repos > 80 → activation sympathique
SPO2_LOW_THRESHOLD = 95.0   # SpO2 < 95 % → sommeil perturbé
SLEEP_EFFICIENCY_LOW = 0.75  # < 75 % → sommeil fragmenté
ALERT_COOLDOWN = timedelta(hours=8)   # une alerte par jour max


async def stress_sleep_node(state: GraphState) -> dict:
    fitbit = state["fitbit_data"]
    user = state["user_state_data"]
    now = datetime.now()

    signals: list[str] = []

    hrv = fitbit.get("hrv_rmssd")
    if hrv is not None and hrv < HRV_LOW_THRESHOLD:
        signals.append(f"VRC faible ({hrv:.1f} ms)")

    bpm = fitbit.get("resting_bpm", 70)
    if bpm > BPM_HIGH_THRESHOLD:
        signals.append(f"BPM élevé ({bpm} bpm)")

    spo2 = fitbit.get("spo2_avg")
    if spo2 is not None and spo2 < SPO2_LOW_THRESHOLD:
        signals.append(f"SpO2 basse ({spo2:.1f} %)")

    sleep_eff = fitbit.get("sleep_efficiency")
    if sleep_eff is not None and sleep_eff < SLEEP_EFFICIENCY_LOW:
        signals.append(f"Sommeil fragmenté ({sleep_eff * 100:.0f} %)")

    # Need at least 2 concurrent signals to trigger
    if len(signals) < 2:
        return {}

    # Cooldown
    last_alert_raw = user.get("last_alerts_at", {}).get("STRESS")
    if last_alert_raw:
        if (now - datetime.fromisoformat(last_alert_raw)) < ALERT_COOLDOWN:
            return {}

    triggered = list(state.get("triggered_conditions", []))
    triggered.append("STRESS")

    context = dict(state.get("condition_context", {}))
    context["stress_signals"] = signals

    return {"triggered_conditions": triggered, "condition_context": context}
