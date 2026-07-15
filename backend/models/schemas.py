from datetime import datetime
from typing import Optional
from enum import Enum
from pydantic import BaseModel, Field


class AlertType(str, Enum):
    SEDENTARITY = "SEDENTARITY"
    POSTPRANDIAL = "POSTPRANDIAL"
    STRESS = "STRESS"


class AlertUrgency(str, Enum):
    MEDIUM = "medium"
    HIGH = "high"


class Alert(BaseModel):
    type: AlertType
    message: str
    action: str
    urgency: AlertUrgency
    timestamp: datetime = Field(default_factory=datetime.now)


class FitbitTokens(BaseModel):
    access_token: str
    refresh_token: str
    expires_at: datetime
    fitbit_user_id: str


class FitbitSnapshot(BaseModel):
    """Sensor data fetched from Fitbit API"""
    steps_today: int = 0
    resting_bpm: int = 70
    hrv_rmssd: Optional[float] = None       # HRV RMSSD in ms — low = stressed
    spo2_avg: Optional[float] = None         # SpO2 % — low = disturbed sleep
    sleep_efficiency: Optional[float] = None  # 0.0–1.0
    sleep_score: Optional[int] = None         # 0–100
    fetched_at: datetime = Field(default_factory=datetime.now)


class UserState(BaseModel):
    """Runtime state per user (held in memory)"""
    user_id: str
    last_movement_at: Optional[datetime] = None   # last detected movement
    last_meal_at: Optional[datetime] = None        # last declared meal
    last_alerts_at: dict[str, datetime] = Field(default_factory=dict)
    fitbit_snapshot: Optional[FitbitSnapshot] = None


class MealDeclaration(BaseModel):
    user_id: str
    meal_type: str = "meal"  # breakfast / lunch / dinner / snack
    timestamp: Optional[datetime] = None           # defaults to now
