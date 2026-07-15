const apiKey = process.env.MISTRAL_API_KEY!
const textModel = process.env.MISTRAL_TEXT_MODEL ?? "mistral-large-latest"
const visionModel = process.env.MISTRAL_VISION_MODEL ?? "pixtral-12b-2409"

const ENDPOINT = "https://api.mistral.ai/v1/chat/completions"

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; content: string; tool_call_id: string; name?: string }

export interface ToolCall {
  id: string
  function: { name: string; arguments: string }
}

export interface ToolDef {
  type: "function"
  function: {
    name: string
    description: string
    parameters: Record<string, unknown>
  }
}

export interface AssistantMessage {
  content: string | null
  tool_calls?: ToolCall[]
}

/** Appel chat Mistral avec support du tool-calling. */
export async function chat(
  messages: ChatMessage[],
  tools?: ToolDef[],
): Promise<AssistantMessage> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: textModel,
      messages,
      ...(tools ? { tools, tool_choice: "auto" } : {}),
      temperature: 0.3,
    }),
  })
  if (!res.ok) {
    throw new Error(`Échec Mistral chat: ${res.status} ${await res.text()}`)
  }
  const data = await res.json()
  const msg = data.choices[0].message
  return { content: msg.content ?? null, tool_calls: msg.tool_calls }
}

/**
 * Extraction d'information depuis une image (écran de glucomètre, plat, etc.)
 * via le modèle vision (Pixtral). Renvoie une description textuelle factuelle.
 */
export async function lireImage(
  base64: string,
  mime: string,
  consigne: string,
): Promise<string> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: visionModel,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: consigne },
            { type: "image_url", image_url: `data:${mime};base64,${base64}` },
          ],
        },
      ],
      temperature: 0,
    }),
  })
  if (!res.ok) {
    throw new Error(`Échec Mistral vision: ${res.status} ${await res.text()}`)
  }
  const data = await res.json()
  return data.choices[0].message.content ?? ""
}
