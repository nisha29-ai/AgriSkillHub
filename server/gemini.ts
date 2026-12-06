import { getSupabaseConfig } from "./supabase-config";

type GeminiResponse = { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

async function callGemini(parts: Array<Record<string, unknown>>, systemInstruction: string) {
  const { geminiApiKey, geminiModel } = getSupabaseConfig();
  if (!geminiApiKey) throw new Error("GEMINI_API_KEY is not configured. Add it to the server environment before using AI features.");
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: systemInstruction }] }, contents: [{ role: "user", parts }], generationConfig: { temperature: 0.2, maxOutputTokens: 700 } }),
  });
  const payload = await response.json() as GeminiResponse & { error?: { message?: string } };
  if (!response.ok) throw new Error(payload.error?.message || `Gemini request failed with status ${response.status}`);
  const text = payload.candidates?.[0]?.content?.parts?.map(part => part.text ?? "").join("").trim();
  if (!text) throw new Error("Gemini returned no analysis text");
  return text;
}

export function askAgricultureAssistant(question: string) {
  return callGemini([{ text: question }], "You are an agriculture education assistant. Give cautious, practical, region-agnostic guidance. Clearly distinguish AI-assisted suggestions from verified agricultural advice and recommend a qualified local expert for diagnosis, pesticide, safety, or legal decisions.");
}

export function analyzeCropImage(imageDataUrl: string, question?: string) {
  return callGemini([{ text: question || "Review this crop image and list observable signs, possible non-diagnostic explanations, and safe next steps." }, { inline_data: { mime_type: imageDataUrl.split(",")[0].match(/data:([^;]+)/)?.[1] || "image/jpeg", data: imageDataUrl.split(",")[1] || "" } }], "You are an agriculture crop-observation assistant. Do not diagnose disease with certainty. Describe only visible signs, give multiple possible explanations, recommend simple observations, and state that a qualified local agronomist must verify advice.");
}
