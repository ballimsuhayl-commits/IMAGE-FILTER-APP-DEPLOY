import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type GenerateRequest = {
  prompt: string;
  images?: (string | null)[];
  model?: string;
};

const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6MB base64-decoded cap (server safety)

/** Parse data URL: data:<mime>;base64,<data> */
function parseDataUrl(input: string): { mimeType: string; data: string } | null {
  const m = input.match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return null;
  return { mimeType: m[1], data: m[2] };
}

function approxBytesFromBase64(b64: string): number {
  // base64 length * 3/4 minus padding. Good enough for safety checks.
  const len = b64.length;
  const pad = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((len * 3) / 4) - pad;
}

async function callGeminiImage(args: {
  apiKey: string;
  model: string;
  prompt: string;
  images: { mimeType: string; data: string }[];
}): Promise<string> {
  const { apiKey, model, prompt, images } = args;

  const parts: any[] = [{ text: prompt }];
  for (const img of images) {
    parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: 0.1,
        // Request an image response
        responseModalities: ["IMAGE"],
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Gemini error: ${res.status} ${res.statusText}${text ? ` - ${text}` : ""}`);
  }

  const json = await res.json();

  const b64 =
    json?.candidates?.[0]?.content?.parts?.find((p: any) => p?.inlineData?.data)?.inlineData?.data;

  if (!b64) throw new Error("Gemini did not return image data.");
  return `data:image/png;base64,${b64}`;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing server API key. Set GOOGLE_API_KEY (recommended) or GOOGLE_GENERATIVE_AI_API_KEY." },
        { status: 500 }
      );
    }

    const body = (await req.json().catch(() => null)) as GenerateRequest | null;
    if (!body || typeof body.prompt !== "string" || body.prompt.trim().length === 0) {
      return NextResponse.json({ error: "Invalid request: prompt is required." }, { status: 400 });
    }

    const prompt = body.prompt.trim();
    const preferredModel = body.model?.trim() || "gemini-2.5-flash-image";
    const fallbackModel = "gemini-2.0-flash-exp";

    const imagesRaw = Array.isArray(body.images) ? body.images.filter(Boolean) as string[] : [];
    const imagesParsed: { mimeType: string; data: string }[] = [];

    for (const dataUrl of imagesRaw) {
      const parsed = parseDataUrl(dataUrl);
      if (!parsed) continue;
      const bytes = approxBytesFromBase64(parsed.data);
      if (bytes > MAX_IMAGE_BYTES) {
        return NextResponse.json(
          { error: `Image too large. Max is ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))}MB.` },
          { status: 413 }
        );
      }
      imagesParsed.push(parsed);
    }

    // Try preferred, then fallback.
    let url: string;
    try {
      url = await callGeminiImage({ apiKey, model: preferredModel, prompt, images: imagesParsed });
    } catch {
      url = await callGeminiImage({ apiKey, model: fallbackModel, prompt, images: imagesParsed });
    }

    return NextResponse.json({ url });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Server error" }, { status: 500 });
  }
}
