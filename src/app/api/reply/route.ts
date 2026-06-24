import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.VENDORKIT_KEY;
    if (!apiKey) return NextResponse.json({ error: "VENDORKIT_KEY not set" }, { status: 500 });

    const { businessType, message } = await req.json();

    const client = new OpenAI({
      baseURL: "https://api.groq.com/openai/v1",
      apiKey,
    });

    const completion = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are a WhatsApp business reply assistant helping small business vendors respond to customers professionally. Always return ONLY a valid JSON array with exactly 3 reply objects — no extra text, no markdown, no explanation.`,
        },
        {
          role: "user",
          content: `Business type: ${businessType}
Customer message: "${message}"

Return exactly this JSON structure with no other text:
[
  {"tone": "Professional", "reply": "..."},
  {"tone": "Friendly", "reply": "..."},
  {"tone": "Quick", "reply": "..."}
]

Rules:
- Each reply must be ready to paste directly into WhatsApp
- Keep replies natural, concise, and conversational
- Use line breaks (\\n) where it improves readability
- Include a greeting in Professional and Friendly
- Quick reply should be 1-2 sentences max
- Never use placeholder text like [Name] or [Product]`,
        },
      ],
      temperature: 0.7,
      max_tokens: 800,
    });

    const raw = completion.choices[0]?.message?.content ?? "[]";
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const replies = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    return NextResponse.json({ replies });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
