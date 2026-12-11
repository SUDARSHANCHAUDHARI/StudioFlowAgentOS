import Anthropic from "@anthropic-ai/sdk";
import { guard, safeError, extractText, safeJson } from "../../../lib/apiGuard";
import { NextRequest, NextResponse } from "next/server";
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MAX_INPUT_CHARS = 4_000;
export async function POST(req: NextRequest) {
  const _guard = guard(req);
  if (_guard) return _guard;
  const { project, message } = await req.json().catch(() => ({}));
  if (typeof project !== "string" || !project.trim()) return NextResponse.json({ error: "Project description required" }, { status: 400 });
  if (message != null && typeof message !== "string") return NextResponse.json({ error: "Message must be text" }, { status: 400 });
  // Cap prompt size: the route is public and every call spends the owner's API credits.
  if (project.length > MAX_INPUT_CHARS || (message?.length ?? 0) > MAX_INPUT_CHARS) return NextResponse.json({ error: "Input too long" }, { status: 413 });
  const prompt = `You are StudioFlow OS, an AI project workspace where agents, tasks, docs, and project memory live together. Given the project and the user's message, respond as the workspace.
Project: ${project}
Message: ${message || "Set up the workspace for this project."}
Return JSON: { "agents": [{ "role": "string", "focus": "string" }], "tasks": ["string"], "docs": [{ "name": "string", "purpose": "string" }], "memoryNotes": ["string"], "reply": "string", "summary": "string" }
Return ONLY valid JSON.`;
  try {
    const msg = await client.messages.create({ model: "claude-sonnet-4-6", max_tokens: 1800, messages: [{ role: "user", content: prompt }] });
    return NextResponse.json(safeJson(extractText(msg)));
  } catch (e) { return safeError(e); }
}
