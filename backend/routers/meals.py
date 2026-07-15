"""
Meal declaration route.

The frontend calls POST /meals/declare when the user logs a meal.
This sets last_meal_at in the user's runtime state, which the
postprandial detection node uses to start its 20-min window.
"""
from fastapi import APIRouter

from models.schemas import MealDeclaration
from services import state_store

router = APIRouter(prefix="/meals", tags=["meals"])


@router.post("/declare")
async def declare_meal(body: MealDeclaration):
    state_store.update_last_meal(body.user_id, body.timestamp)
    return {"status": "ok", "meal_type": body.meal_type}
