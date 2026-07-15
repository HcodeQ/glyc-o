/**
 * Envoie le snapshot Health Connect au backend FastAPI.
 * Le backend le stocke dans state_store et le graph LangGraph peut l'utiliser.
 */
import { WearableSnapshot } from "./healthConnect"

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL?.trim() || "http://localhost:8000"

export async function postSnapshot(userId: string, snapshot: WearableSnapshot): Promise<void> {
  const res = await fetch(`${BACKEND_URL}/wearable/snapshot`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId, ...snapshot }),
  })
  if (!res.ok) {
    throw new Error(`Backend error: ${res.status}`)
  }
}
