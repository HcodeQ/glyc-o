"""
Fitbit OAuth2 routes.

GET  /fitbit/auth            → redirect user to Fitbit consent screen
GET  /fitbit/callback        → receive code, store tokens, redirect to frontend
GET  /fitbit/status/{uid}    → check if user has a connected Fitbit account
DELETE /fitbit/disconnect/{uid} → revoke and remove tokens
"""
import hashlib
import hmac

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse

from config import settings
from models.schemas import FitbitTokens
from services import fitbit_client, state_store

router = APIRouter(prefix="/fitbit", tags=["fitbit"])


def _sign_state(user_id: str) -> str:
    """Create an HMAC-signed state param so we can trust the OAuth callback."""
    return hmac.new(
        settings.secret_key.encode(), user_id.encode(), hashlib.sha256
    ).hexdigest()


def _verify_state(user_id: str, state_param: str) -> bool:
    expected = _sign_state(user_id)
    return hmac.compare_digest(expected, state_param)


@router.get("/auth")
async def fitbit_auth(user_id: str = Query(..., description="App user ID")):
    """
    Redirect user to Fitbit OAuth consent page.
    The user_id is embedded in the state param (HMAC-signed).
    """
    state_param = f"{user_id}:{_sign_state(user_id)}"
    url = fitbit_client.build_authorization_url(state_param)
    return RedirectResponse(url)


@router.get("/callback")
async def fitbit_callback(code: str, state: str):
    """
    Fitbit redirects here after the user grants permission.
    Exchange the code for tokens and store them.
    """
    try:
        user_id, sig = state.rsplit(":", 1)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid state parameter")

    if not _verify_state(user_id, sig):
        raise HTTPException(status_code=400, detail="State verification failed")

    try:
        tokens: FitbitTokens = await fitbit_client.exchange_code_for_tokens(code)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Fitbit token exchange failed: {exc}")

    state_store.save_fitbit_tokens(user_id, tokens)

    # Redirect back to the frontend dashboard
    return RedirectResponse(f"{settings.frontend_url}/dashboard?fitbit=connected")


@router.get("/status/{user_id}")
async def fitbit_status(user_id: str):
    tokens = state_store.get_fitbit_tokens(user_id)
    return {"connected": tokens is not None}


@router.get("/snapshot/{user_id}")
async def fitbit_snapshot(user_id: str):
    """Return the latest cached Fitbit snapshot for a user."""
    user_state = state_store.get_user_state(user_id)
    if not user_state.fitbit_snapshot:
        raise HTTPException(status_code=404, detail="No snapshot available yet")
    return user_state.fitbit_snapshot.model_dump()


@router.delete("/disconnect/{user_id}")
async def fitbit_disconnect(user_id: str):
    """Remove the stored tokens for a user."""
    return {"disconnected": state_store.delete_fitbit_tokens(user_id)}
