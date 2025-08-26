import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

export const dynamic = "force-dynamic"; // helps ensure cookies are read in dev

interface JWTPayload {
  userId: string;
  email: string;
}

// Helper: extract JSON array from model output safely
function extractJsonArray(text: string): any[] {
  // Remove code fences if present
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    // strip ```json ... ``` or ``` ... ```
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  }

  // If still not a pure JSON array, try to slice from first '[' to last ']'
  if (!(cleaned.startsWith("[") && cleaned.endsWith("]"))) {
    const first = cleaned.indexOf("[");
    const last = cleaned.lastIndexOf("]");
    if (first !== -1 && last !== -1 && last > first) {
      cleaned = cleaned.slice(first, last + 1);
    }
  }

  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) throw new Error("Parsed content is not an array");
  return parsed;
}

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Flashcards generation request received");

    // Get token from cookie OR Authorization header (Bearer)
    const cookieToken = cookies().get("token")?.value;
    const headerAuth = request.headers.get("authorization") || "";
    const headerToken = headerAuth.startsWith("Bearer ") ? headerAuth.slice(7) : undefined;
    const token = cookieToken ?? headerToken;

    if (!token) {
      console.log("[v0] No token found");
      return NextResponse.json({ error: "Unauthorized: no token" }, { status: 401 });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.log("[v0] JWT_SECRET not configured");
      return NextResponse.json({ error: "Server configuration error (JWT)" }, { status: 500 });
    }

    let decoded: JWTPayload;
    try {
      // Adjust algorithm if you sign with something else
      decoded = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] }) as JWTPayload;
      console.log("[v0] Authenticated user:", decoded.userId);
    } catch (error: any) {
      console.log("[v0] Invalid token:", error?.name || error);
      return NextResponse.json({ error: `Invalid token: ${error?.name || "verify_failed"}` }, { status: 401 });
    }

    // Get request body
    const body = await request.json().catch(() => ({}));
    const content: unknown = (body as any).content;

    if (!content || typeof content !== "string" || content.trim().length === 0) {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }

    console.log("[v0] Content length:", content.length);

    // OpenAI config
    const openaiApiKey = process.env.OPENAI_API_KEY;
    const openaiModel = process.env.OPENAI_MODEL || "gpt-4o-mini";

    if (!openaiApiKey) {
      console.log("[v0] OpenAI API key not configured");
      return NextResponse.json({ error: "OpenAI API key not configured" }, { status: 500 });
    }

    console.log("[v0] Using OpenAI model:", openaiModel);

    // Generate flashcards using OpenAI
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: openaiModel,
        messages: [
          {
            role: "system",
            content: `You are an expert educator who creates effective flashcards for studying. 
Create exactly 8-10 flashcards from the provided study material.

Rules:
- Each flashcard should have a clear, specific question and a concise answer
- Questions should test understanding, not just memorization
- Answers should be informative but brief (1-3 sentences)
- Cover the most important concepts from the material
- Use varied question types (what, how, why, when, etc.)

Return ONLY a valid JSON array in this exact format:
[
  {"question": "What is...", "answer": "..."},
  {"question": "How does...", "answer": "..."}
]`,
          },
          {
            role: "user",
            content: `Create flashcards from this study material:\n\n${content}`,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text().catch(() => "");
      console.log("[v0] OpenAI API error:", response.status, errorData);
      return NextResponse.json(
        { error: `Failed to generate flashcards (OpenAI ${response.status})` },
        { status: 500 },
      );
    }

    const data = await response.json();
    console.log("[v0] OpenAI response received");

    // Parse the generated flashcards
    let flashcards: Array<{ question: string; answer: string }>;
    try {
      const raw = data.choices?.[0]?.message?.content;
      if (!raw || typeof raw !== "string") {
        throw new Error("No content in OpenAI response");
      }

      const parsed = extractJsonArray(raw);

      // Validate shape
      const validated = parsed.filter(
        (card) =>
          card &&
          typeof card === "object" &&
          typeof (card as any).question === "string" &&
          typeof (card as any).answer === "string" &&
          (card as any).question.trim().length > 0 &&
          (card as any).answer.trim().length > 0,
      );

      if (validated.length === 0) {
        throw new Error("No valid flashcards generated");
      }

      // Optionally constrain to 8–10
      flashcards = validated.slice(0, 10);
      console.log("[v0] Generated", flashcards.length, "flashcards");
    } catch (parseError) {
      console.log("[v0] Error parsing flashcards:", parseError);
      console.log("[v0] Raw content:", data.choices?.[0]?.message?.content);
      return NextResponse.json({ error: "Failed to parse generated flashcards" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      flashcards,
      count: flashcards.length,
      userId: decoded.userId,
    });
  } catch (error: any) {
    console.error("[v0] Error in flashcards generation:", error);
    return NextResponse.json({ error: error?.message || "Unknown error" }, { status: 500 });
  }
}
