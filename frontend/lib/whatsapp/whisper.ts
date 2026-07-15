const apiKey = process.env.WHISPER_API_KEY!
const baseUrl = process.env.WHISPER_BASE_URL ?? "https://api.openai.com/v1"
const model = process.env.WHISPER_MODEL ?? "whisper-1"

/**
 * Transcrit un message vocal en texte (français) via un endpoint compatible OpenAI.
 * Fonctionne avec OpenAI Whisper ou Groq.
 */
export async function transcrire(
  buffer: Buffer,
  contentType: string,
): Promise<string> {
  const ext = contentType.includes("ogg")
    ? "ogg"
    : contentType.includes("mpeg") || contentType.includes("mp3")
      ? "mp3"
      : contentType.includes("wav")
        ? "wav"
        : "ogg"

  const form = new FormData()
  form.append("file", new Blob([new Uint8Array(buffer)], { type: contentType }), `audio.${ext}`)
  form.append("model", model)
  form.append("language", "fr")

  const res = await fetch(`${baseUrl}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  })
  if (!res.ok) {
    throw new Error(`Échec transcription Whisper: ${res.status} ${await res.text()}`)
  }
  const data = (await res.json()) as { text: string }
  return data.text
}
