"""
Reçoit le snapshot Health Connect depuis l'app mobile Expo.
Remplace le polling Fitbit pour les utilisateurs sans Fitbit.

POST /wearable/snapshot
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

from models.schemas import FitbitSnapshot
import services.state_store as state_store

router = APIRouter(prefix="/wearable", tags=["wearable"])


class WearableSnapshotBody(BaseModel):
    user_id: str
    steps_today: int = 0
    resting_bpm: int = 70
    hrv_rmssd: Optional[float] = None
    spo2_avg: Optional[float] = None
    sleep_efficiency: Optional[float] = None
    sleep_score: Optional[int] = None
    fetched_at: Optional[str] = None


@router.post("/snapshot")
async def receive_snapshot(body: WearableSnapshotBody):
    try:
        fetched_at = (
            datetime.fromisoformat(body.fetched_at.replace("Z", "+00:00"))
            if body.fetched_at
            else datetime.now()
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="fetched_at must be an ISO 8601 datetime") from exc

    snapshot = FitbitSnapshot(
        steps_today=body.steps_today,
        resting_bpm=body.resting_bpm,
        hrv_rmssd=body.hrv_rmssd,
        spo2_avg=body.spo2_avg,
        sleep_efficiency=body.sleep_efficiency,
        sleep_score=body.sleep_score,
        fetched_at=fetched_at,
    )
    state_store.update_fitbit_snapshot(body.user_id, snapshot)

    # Déclencher immédiatement le graph LangGraph pour cet utilisateur
    from agents.graph import process_user_with_snapshot
    import asyncio
    asyncio.create_task(process_user_with_snapshot(body.user_id, snapshot))

    return {"status": "ok"}
