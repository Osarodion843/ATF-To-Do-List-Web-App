import { connection } from "next/server";

// Runs on every request (never prerendered) so uptime checks hit the live server.
export async function GET() {
  await connection();
  return Response.json({ ok: true });
}
