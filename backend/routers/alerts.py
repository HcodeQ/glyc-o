"""
SSE alert stream.

GET /alerts/stream/{user_id}

The frontend opens an EventSource to this endpoint.
Alerts are pushed by the LangGraph scheduler; heartbeat events are sent
every 30 s to keep the connection alive through proxies.
"""
import asyncio
import json

from fastapi import APIRouter
from sse_starlette.sse import EventSourceResponse

from services import state_store

router = APIRouter(prefix="/alerts", tags=["alerts"])

HEARTBEAT_INTERVAL = 30  # seconds


@router.get("/stream/{user_id}")
async def alert_stream(user_id: str):
    queue = state_store.get_or_create_queue(user_id)

    async def event_generator():
        while True:
            try:
                alert_dict = await asyncio.wait_for(queue.get(), timeout=HEARTBEAT_INTERVAL)
                yield {
                    "event": "alert",
                    "data": json.dumps(alert_dict, ensure_ascii=False),
                }
            except asyncio.TimeoutError:
                # Keep connection alive
                yield {"event": "heartbeat", "data": ""}

    return EventSourceResponse(event_generator())
