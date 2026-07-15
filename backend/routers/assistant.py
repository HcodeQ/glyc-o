"""
Assistant nutritionnel — routes HTTP.

Endpoints:
  POST /assistant/chat               — envoyer un message (démarre ou continue un thread)
  POST /assistant/escalation-response — répondre oui/non à la demande d'escalade
  GET  /assistant/status/{thread_id} — état courant (utilisé pour le polling frontend)
  GET  /assistant/pending            — [admin] questions en attente du médecin
  POST /assistant/doctor-respond/{thread_id} — [admin] réponse du médecin
"""

import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException
from langchain_core.messages import HumanMessage
from langgraph.types import Command
from pydantic import BaseModel

from agents.assistant_graph import assistant_graph, get_thread_info, _get_interrupt_value

router = APIRouter(prefix="/assistant", tags=["assistant"])

# Stockage en mémoire des questions en attente du médecin
# Clé: thread_id, valeur: {question, user_id, timestamp}
_pending_doctor: dict[str, dict] = {}


# ─── Schemas ─────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str
    user_id: Optional[str] = None
    thread_id: Optional[str] = None


class ChatResponse(BaseModel):
    thread_id: str
    reply: Optional[str] = None
    status: str  # "active" | "awaiting_escalation" | "awaiting_doctor"
    escalation_prompt: Optional[str] = None


class EscalationRequest(BaseModel):
    thread_id: str
    confirmed: bool


class DoctorResponseBody(BaseModel):
    response: str


class PendingQuestion(BaseModel):
    thread_id: str
    question: str
    user_id: Optional[str] = None
    timestamp: str


# ─── Endpoints ───────────────────────────────────────────────────────────────

@router.post("/chat", response_model=ChatResponse)
async def chat(body: ChatRequest) -> ChatResponse:
    thread_id = body.thread_id or str(uuid.uuid4())
    config = {"configurable": {"thread_id": thread_id}}

    # Bloquer si le thread attend déjà la réponse du médecin
    current_state = await assistant_graph.aget_state(config)
    if current_state.values:
        existing_interrupt = _get_interrupt_value(current_state)
        if existing_interrupt and existing_interrupt["type"] == "waiting_doctor":
            raise HTTPException(
                status_code=409,
                detail="Messagerie verrouillée — en attente de la réponse du médecin.",
            )
        if existing_interrupt and existing_interrupt["type"] == "escalation":
            raise HTTPException(
                status_code=409,
                detail="En attente de votre décision sur la consultation médicale.",
            )

    await assistant_graph.ainvoke(
        {"messages": [HumanMessage(content=body.message)]},
        config,
    )

    info = await get_thread_info(thread_id)

    if info["status"] == "awaiting_escalation":
        return ChatResponse(
            thread_id=thread_id,
            status="awaiting_escalation",
            escalation_prompt=info.get("escalation_prompt"),
        )

    return ChatResponse(
        thread_id=thread_id,
        reply=info.get("last_reply"),
        status="active",
    )


@router.post("/escalation-response", response_model=ChatResponse)
async def escalation_response(body: EscalationRequest) -> ChatResponse:
    config = {"configurable": {"thread_id": body.thread_id}}

    current_state = await assistant_graph.aget_state(config)
    interrupt_val = _get_interrupt_value(current_state)

    if not interrupt_val or interrupt_val["type"] != "escalation":
        raise HTTPException(
            status_code=409,
            detail="Ce thread n'est pas en attente d'une décision d'escalade.",
        )

    # Reprendre le graph avec la décision de l'utilisateur
    await assistant_graph.ainvoke(Command(resume=body.confirmed), config)

    info = await get_thread_info(body.thread_id)

    if info["status"] == "awaiting_doctor":
        # Récupérer la question originale pour l'interface médecin
        state_snapshot = await assistant_graph.aget_state(config)
        messages = state_snapshot.values.get("messages", [])
        question = next(
            (m.content for m in reversed(messages) if isinstance(m, HumanMessage)),
            "Question non disponible",
        )
        _pending_doctor[body.thread_id] = {
            "question": question,
            "user_id": None,
            "timestamp": datetime.now().isoformat(),
        }

        return ChatResponse(
            thread_id=body.thread_id,
            reply=(
                "Votre question a été transmise à votre médecin. "
                "Vous ne pouvez plus envoyer de messages tant qu'il n'a pas répondu."
            ),
            status="awaiting_doctor",
        )

    # L'utilisateur a décliné — l'IA a répondu normalement
    return ChatResponse(
        thread_id=body.thread_id,
        reply=info.get("last_reply"),
        status="active",
    )


@router.get("/status/{thread_id}", response_model=ChatResponse)
async def get_status(thread_id: str) -> ChatResponse:
    """Polling endpoint : le frontend l'appelle toutes les 5 s quand awaiting_doctor."""
    info = await get_thread_info(thread_id)

    if info["status"] == "not_found":
        raise HTTPException(status_code=404, detail="Thread non trouvé.")

    return ChatResponse(
        thread_id=thread_id,
        reply=info.get("last_reply"),
        status=info["status"],
        escalation_prompt=info.get("escalation_prompt"),
    )


@router.get("/pending", response_model=list[PendingQuestion])
async def get_pending_questions() -> list[PendingQuestion]:
    """[Admin] Retourne toutes les questions en attente du médecin."""
    return [
        PendingQuestion(
            thread_id=tid,
            question=data["question"],
            user_id=data.get("user_id"),
            timestamp=data["timestamp"],
        )
        for tid, data in _pending_doctor.items()
    ]


@router.post("/doctor-respond/{thread_id}")
async def doctor_respond(thread_id: str, body: DoctorResponseBody):
    """[Admin] Le médecin soumet sa réponse — déverrouille la messagerie patient."""
    config = {"configurable": {"thread_id": thread_id}}

    current_state = await assistant_graph.aget_state(config)
    interrupt_val = _get_interrupt_value(current_state)

    if not interrupt_val or interrupt_val["type"] != "waiting_doctor":
        raise HTTPException(
            status_code=409,
            detail="Ce thread n'est pas en attente d'une réponse médicale.",
        )

    await assistant_graph.ainvoke(Command(resume=body.response), config)
    _pending_doctor.pop(thread_id, None)

    return {"status": "ok", "thread_id": thread_id}
