from typing import TypedDict, Optional


class GraphState(TypedDict):
    user_id: str
    fitbit_data: dict              # FitbitSnapshot as plain dict
    user_state_data: dict          # UserState as plain dict (avoids Pydantic in TypedDict)
    triggered_conditions: list[str]  # populated by detection nodes
    condition_context: dict          # extra data passed to the LLM (durations, signal values)
    alerts: list[dict]               # final Alert dicts emitted by generate_messages node
