import { NextResponse } from "next/server";
import { listVotes, usingPersistentStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ persistent: usingPersistentStore(), votes: await listVotes() });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Could not load results." }, { status: 500 });
  }
}
