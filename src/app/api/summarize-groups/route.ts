import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

interface GroupInfo {
  filePath: string;
  functionNames: string[];
  functionTypes: string[];
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    // Graceful fallback if no API key
    if (!apiKey) {
      return NextResponse.json({ summaries: {} });
    }

    const body = await request.json();
    const groups: GroupInfo[] = body.groups;

    if (!groups || groups.length === 0) {
      return NextResponse.json({ summaries: {} });
    }

    const openai = new OpenAI({ apiKey });

    // Build a prompt listing all file groups
    const groupDescriptions = groups.map((g) => {
      const fns = g.functionNames.map((name, i) => `${name} (${g.functionTypes[i]})`).join(", ");
      return `- ${g.filePath}: ${fns}`;
    }).join("\n");

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a concise code analyzer. Given a list of Convex backend files with their functions, generate a short descriptive name (3-6 words) for each file that describes its purpose. Return ONLY valid JSON mapping file paths to descriptive names. No markdown formatting.",
        },
        {
          role: "user",
          content: `Generate short descriptive names (3-6 words each) for these backend files:\n\n${groupDescriptions}\n\nReturn JSON like: {"convex/users.ts": "User Authentication & Profiles", ...}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0]?.message?.content?.trim();
    if (!content) {
      return NextResponse.json({ summaries: {} });
    }

    // Parse the JSON response
    const summaries: Record<string, string> = JSON.parse(content);

    return NextResponse.json({ summaries });
  } catch (error) {
    console.error("Group summarization error:", error);
    // Graceful fallback on error
    return NextResponse.json({ summaries: {} });
  }
}
