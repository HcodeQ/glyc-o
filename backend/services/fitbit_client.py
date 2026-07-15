"""
Fitbit OAuth2 + API wrapper.

Endpoints used:
  Activities summary  → GET /1/user/-/activities/date/{date}.json
  Heart rate          → GET /1/user/-/activities/heart/date/{date}/1d.json
  Sleep               → GET /1/user/-/sleep/date/{date}.json
  HRV                 → GET /1/user/-/hrv/date/{date}.json
  SpO2                → GET /1/user/-/spo2/date/{date}/all.json
"""
import base64
from datetime import datetime, timedelta
from typing import Optional
from urllib.parse import urlencode

import httpx

from config import settings
from models.schemas import FitbitTokens, FitbitSnapshot

FITBIT_API_BASE = "https://api.fitbit.com"
FITBIT_AUTH_URL = "https://www.fitbit.com/oauth2/authorize"
FITBIT_TOKEN_URL = "https://api.fitbit.com/oauth2/token"
SCOPES = "activity heartrate sleep profile"


# ─── OAuth helpers ────────────────────────────────────────────────────────────

def build_authorization_url(state_param: str) -> str:
    params = {
        "client_id": settings.fitbit_client_id,
        "response_type": "code",
        "scope": SCOPES,
        "redirect_uri": settings.fitbit_redirect_uri,
        "state": state_param,
    }
    return f"{FITBIT_AUTH_URL}?{urlencode(params)}"


async def exchange_code_for_tokens(code: str) -> FitbitTokens:
    credentials = f"{settings.fitbit_client_id}:{settings.fitbit_client_secret}"
    b64 = base64.b64encode(credentials.encode()).decode()

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            FITBIT_TOKEN_URL,
            headers={
                "Authorization": f"Basic {b64}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data={
                "code": code,
                "grant_type": "authorization_code",
                "redirect_uri": settings.fitbit_redirect_uri,
            },
        )
        resp.raise_for_status()
        data = resp.json()

    return FitbitTokens(
        access_token=data["access_token"],
        refresh_token=data["refresh_token"],
        expires_at=datetime.now() + timedelta(seconds=data["expires_in"]),
        fitbit_user_id=data["user_id"],
    )


async def refresh_tokens(tokens: FitbitTokens) -> FitbitTokens:
    credentials = f"{settings.fitbit_client_id}:{settings.fitbit_client_secret}"
    b64 = base64.b64encode(credentials.encode()).decode()

    async with httpx.AsyncClient() as client:
        resp = await client.post(
            FITBIT_TOKEN_URL,
            headers={
                "Authorization": f"Basic {b64}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data={
                "grant_type": "refresh_token",
                "refresh_token": tokens.refresh_token,
            },
        )
        resp.raise_for_status()
        data = resp.json()

    return FitbitTokens(
        access_token=data["access_token"],
        refresh_token=data["refresh_token"],
        expires_at=datetime.now() + timedelta(seconds=data["expires_in"]),
        fitbit_user_id=tokens.fitbit_user_id,
    )


# ─── API client ───────────────────────────────────────────────────────────────

class FitbitClient:
    def __init__(self, tokens: FitbitTokens):
        self.tokens = tokens

    async def _get(self, path: str) -> dict:
        """Authenticated GET, auto-refreshes token if expired."""
        if datetime.now() >= self.tokens.expires_at - timedelta(minutes=5):
            self.tokens = await refresh_tokens(self.tokens)

        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{FITBIT_API_BASE}{path}",
                headers={"Authorization": f"Bearer {self.tokens.access_token}"},
            )
            resp.raise_for_status()
            return resp.json()

    async def get_snapshot(self) -> dict:
        """Fetch all relevant biometric data and return as a plain dict."""
        today = datetime.now().strftime("%Y-%m-%d")
        snapshot: dict = {}

        # ── Activity (steps) ──────────────────────────────────────────────────
        try:
            activity = await self._get(f"/1/user/-/activities/date/{today}.json")
            snapshot["steps_today"] = activity["summary"].get("steps", 0)
        except Exception:
            snapshot["steps_today"] = 0

        # ── Heart rate (resting BPM) ──────────────────────────────────────────
        try:
            hr_data = await self._get(f"/1/user/-/activities/heart/date/{today}/1d.json")
            resting = hr_data["activities-heart"][0]["value"].get("restingHeartRate")
            snapshot["resting_bpm"] = resting if resting else 70
        except Exception:
            snapshot["resting_bpm"] = 70

        # ── HRV ───────────────────────────────────────────────────────────────
        try:
            hrv_data = await self._get(f"/1/user/-/hrv/date/{today}.json")
            entries = hrv_data.get("hrv", [])
            if entries:
                snapshot["hrv_rmssd"] = entries[-1]["value"].get("rmssd")
        except Exception:
            snapshot["hrv_rmssd"] = None

        # ── SpO2 ──────────────────────────────────────────────────────────────
        try:
            spo2_data = await self._get(f"/1/user/-/spo2/date/{today}/all.json")
            readings = spo2_data.get("minutes", [])
            if readings:
                values = [r["value"] for r in readings if isinstance(r.get("value"), (int, float))]
                snapshot["spo2_avg"] = sum(values) / len(values) if values else None
        except Exception:
            snapshot["spo2_avg"] = None

        # ── Sleep ─────────────────────────────────────────────────────────────
        try:
            sleep_data = await self._get(f"/1/user/-/sleep/date/{today}.json")
            summary = sleep_data.get("summary", {})
            total_min = summary.get("totalMinutesAsleep", 0)
            time_in_bed = summary.get("totalTimeInBed", 1)
            snapshot["sleep_efficiency"] = total_min / time_in_bed if time_in_bed else None
            snapshot["sleep_score"] = sleep_data.get("sleep", [{}])[0].get("efficiency")
        except Exception:
            snapshot["sleep_efficiency"] = None
            snapshot["sleep_score"] = None

        snapshot["fetched_at"] = datetime.now().isoformat()
        return snapshot
