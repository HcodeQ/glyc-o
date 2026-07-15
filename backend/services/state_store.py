"""
In-memory store for:
- User runtime state (last movement, last meal, alert cooldowns)
- Fitbit OAuth tokens
- Per-user asyncio Queues for SSE alert delivery
"""
import asyncio
from datetime import datetime
from typing import Optional

from models.schemas import FitbitTokens, UserState, FitbitSnapshot


# ─── Storage ─────────────────────────────────────────────────────────────────

_user_states: dict[str, UserState] = {}
_fitbit_tokens: dict[str, FitbitTokens] = {}
_alert_queues: dict[str, asyncio.Queue] = {}


# ─── User state ──────────────────────────────────────────────────────────────

def get_user_state(user_id: str) -> UserState:
    if user_id not in _user_states:
        _user_states[user_id] = UserState(user_id=user_id)
    return _user_states[user_id]


def set_user_state(user_id: str, state: UserState) -> None:
    _user_states[user_id] = state


def update_last_movement(user_id: str) -> None:
    state = get_user_state(user_id)
    state.last_movement_at = datetime.now()
    set_user_state(user_id, state)


def update_last_meal(user_id: str, timestamp: Optional[datetime] = None) -> None:
    state = get_user_state(user_id)
    state.last_meal_at = timestamp or datetime.now()
    set_user_state(user_id, state)


def update_fitbit_snapshot(user_id: str, snapshot: FitbitSnapshot) -> None:
    state = get_user_state(user_id)
    # Detect movement: if steps increased since last snapshot, record it
    if state.fitbit_snapshot and snapshot.steps_today > state.fitbit_snapshot.steps_today:
        state.last_movement_at = datetime.now()
    state.fitbit_snapshot = snapshot
    set_user_state(user_id, state)


def record_alert_sent(user_id: str, alert_type: str) -> None:
    state = get_user_state(user_id)
    state.last_alerts_at[alert_type] = datetime.now()
    set_user_state(user_id, state)


# ─── Fitbit tokens ────────────────────────────────────────────────────────────

def save_fitbit_tokens(user_id: str, tokens: FitbitTokens) -> None:
    _fitbit_tokens[user_id] = tokens


def get_fitbit_tokens(user_id: str) -> Optional[FitbitTokens]:
    return _fitbit_tokens.get(user_id)


def get_all_connected_user_ids() -> list[str]:
    """Return all user IDs that have a Fitbit token."""
    return list(_fitbit_tokens.keys())


def delete_fitbit_tokens(user_id: str) -> bool:
    """Remove a user's Fitbit tokens and report whether they existed."""
    return _fitbit_tokens.pop(user_id, None) is not None


# ─── SSE alert queues ─────────────────────────────────────────────────────────

def get_or_create_queue(user_id: str) -> asyncio.Queue:
    if user_id not in _alert_queues:
        _alert_queues[user_id] = asyncio.Queue()
    return _alert_queues[user_id]


async def push_alert(user_id: str, alert_dict: dict) -> None:
    queue = get_or_create_queue(user_id)
    await queue.put(alert_dict)
