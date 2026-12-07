
import { getSupabaseConfig } from "./supabase-config";

type InteractionResponse = {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  error?: { message?: string };
};

async function callGemini(
  input: Array<Record<string, unknown>>,
  systemInstruction: string
) {
  const { geminiApiKey, geminiModel } = getSupabaseConfig();

  if (!geminiApiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/interactions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": geminiApiKey,
      },
      body: JSON.stringify({
        model: geminiModel || "gemini-3.8-flash",
        input: [
          { type: "text", text: systemInstruction },
          ...input,
        ],
      }),
    }
  );

  const payload = await response.json() as InteractionResponse;

  if (!response.ok) {
    
let payload: InteractionResponse = {};

for (let attempt = 0; attempt < 4; attempt++) {
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/interactions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": geminiApiKey,
      },
      body: JSON.stringify({
        model: geminiModel || "gemini-3.8-flash",
        input: [
          { type: "text", text: systemInstruction },
          ...input,
        ],
      }),
    }
  );

  payload = await response.json() as InteractionResponse;

  if (response.ok) break;

  const retryable = [408, 429, 500, 502, 503, 504].includes(response.status);

  if (!retryable || attempt === 3) {
    throw new Error(
      payload.error?.message || `Gemini request failed: ${response.status}`
    );
  }

  await new Promise(resolve =>
    setTimeout(resolve, 1000 * Math.pow(2, attempt))
  );
}

  }

  const text = payload.steps
    ?.filter(step => step.type === "model_output")
    .flatMap(step => step.content ?? [])
    .filter(part => part.type === "text")
    .map(part => part.text ?? "")
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("Gemini returned no analysis text.");
  }

  return text;
}

export function askAgricultureAssistant(question: string) {
  return callGemini(
    [{ type: "text", text: question }],
    "You are an agriculture education assistant. Give cautious, practical, region-agnostic guidance. Distinguish AI suggestions from verified advice."
  );
}

export function analyzeCropImage(
  imageDataUrl: string,
  question?: string
) {
  const mimeType =
    imageDataUrl.split(",")[0].match(/data:([^;]+)/)?.[1] ||
    "image/jpeg";

  const imageBase64 = imageDataUrl.split(",")[1] || "";

  return callGemini(
    [
      {
        type: "text",
        text: question ||
          "Review this crop image. Describe visible signs, possible explanations, and safe next steps.",
      },
      {
        type: "image",
        data: imageBase64,
        mime_type: mimeType,
      },
    ],
    "You are an agriculture crop-observation assistant. Do not diagnose disease with certainty. Describe visible signs, give possible explanations, suggest safe observations, and recommend verification by a qualified local agronomist."
  );
}
