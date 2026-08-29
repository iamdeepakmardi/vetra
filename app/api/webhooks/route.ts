import type { NextRequest } from "next/server";

/**
 * Agency Webhook Endpoint (e.g. for external bank / payment gateway alerts if needed).
 */
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json().catch(() => ({}));
    console.log("[agency-webhook]", { receivedAt: new Date().toISOString(), payload });
    return new Response(JSON.stringify({ status: "received" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response("Invalid request", { status: 400 });
  }
}
