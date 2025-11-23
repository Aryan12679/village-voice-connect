import { detectCategoryFromTranscript, detectPriorityFromTranscript, generateTitleFromTranscript } from "../_shared/classifier.ts";

type TranscriptionPayload = {
  audioBase64: string;
  language?: string;
};

type OpenAITranscriptionResponse = {
  text?: string;
  segments?: { text: string }[];
};

const decodeBase64ToUint8Array = (base64: string) => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
};

type Suggestion = {
  title: string;
  description: string;
  category: string;
  priority: string;
};

const buildSuggestion = (text: string): Suggestion => {
  return {
    title: generateTitleFromTranscript(text),
    description: text,
    category: detectCategoryFromTranscript(text),
    priority: detectPriorityFromTranscript(text),
  };
};

const transcribeWithOpenAI = async (audioBase64: string, language = "hi") => {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const audioBytes = decodeBase64ToUint8Array(audioBase64);
  const audioFile = new File([audioBytes], `complaint-${Date.now()}.webm`, {
    type: "audio/webm",
  });

  const formData = new FormData();
  formData.append("file", audioFile);
  formData.append("model", "gpt-4o-mini-transcribe");
  formData.append("response_format", "json");
  formData.append("temperature", "0");
  formData.append("language", language);

  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("OpenAI transcription failed", errorText);
    throw new Error("Transcription request failed");
  }

  const data = (await response.json()) as OpenAITranscriptionResponse;
  const transcript = data.text || data.segments?.map((segment) => segment.text).join(" ") || "";
  return transcript.trim();
};

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const payload = (await req.json()) as TranscriptionPayload;
    if (!payload.audioBase64) {
      return new Response(JSON.stringify({ error: "audioBase64 missing" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    let transcript = "";
    try {
      transcript = await transcribeWithOpenAI(payload.audioBase64, payload.language);
    } catch (error) {
      console.error("OpenAI transcription error", error);
      transcript = "";
    }

    if (!transcript) {
      transcript = "Voice recording received but transcription failed.";
    }

    const suggestion = buildSuggestion(transcript);

    return new Response(
      JSON.stringify({ transcript, suggestion }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Transcribe function error", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
