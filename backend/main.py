"""
GlycéO — FastAPI backend

Startup sequence:
1. FastAPI app with CORS for the Next.js frontend
2. AsyncIOScheduler polls Fitbit every 5 min for all connected users
3. LangGraph runs detection logic and pushes alerts to SSE queues
"""
import asyncio
import sys
from contextlib import asynccontextmanager
from pathlib import Path

# Existing backend modules use imports relative to this directory. Keeping it
# on sys.path supports both `cd backend; uvicorn main:app` and `python -m app.main`.
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from routers import fitbit, meals, alerts, wearable, assistant
import services.state_store as state_store

scheduler = AsyncIOScheduler()


async def _poll_all_users() -> None:
    """Called by the scheduler every 5 minutes."""
    from agents.graph import process_user

    user_ids = state_store.get_all_connected_user_ids()
    if user_ids:
        await asyncio.gather(*[process_user(uid) for uid in user_ids])


@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.add_job(_poll_all_users, "interval", minutes=5, id="fitbit_poll")
    scheduler.start()
    yield
    scheduler.shutdown()


app = FastAPI(
    title="GlycéO API",
    version="0.1.0",
    description="Backend IA pour la gestion de la résistance à l'insuline",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(fitbit.router)
app.include_router(meals.router)
app.include_router(alerts.router)
app.include_router(wearable.router)
app.include_router(assistant.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
