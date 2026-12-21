import { NextResponse } from "next/server";
import { listVotes, saveVote, usingPersistentStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const TIMES = new Set(["11:20 AM", "3:15 PM", "7:00 PM"]);

function cleanChoices(choices) {
  if (!Array.isArray(choices)) return [];
  const seen = new Set();
  return choices.filter((choice) => {
    if (!choice || typeof choice.date !== "string" || !TIMES.has(choice.time)) return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(choice.date)) return false;
    const key = `${choice.date}|${choice.time}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 6);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim().slice(0, 40);
    const voterId = String(body.voterId || "").trim().slice(0, 80);
    const choices = cleanChoices(body.choices);
    if (!name) return NextResponse.json({ error: "Enter your name." }, { status: 400 });
    if (!voterId) return NextResponse.json({ error: "Missing voter id." }, { status: 400 });
    const byDay = new Map();
    for (const choice of choices) byDay.set(choice.date, (byDay.get(choice.date) || 0) + 1);
    if (byDay.size < 2 || byDay.size > 3 || [...byDay.values()].some((count) => count > 2)) {
      return NextResponse.json({ error: "Pick 2 or 3 days, with at most 2 times per day." }, { status: 400 });
    }
    await saveVote(voterId, { name, choices, updatedAt: new Date().toISOString() });
    return NextResponse.json({ ok: true, persistent: usingPersistentStore(), votes: await listVotes() });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Could not save vote." }, { status: 500 });
  }
}
