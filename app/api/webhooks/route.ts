import { NextResponse, type NextRequest } from "next/server";

/**
 * Agency Webhook Endpoint
 * Ingests external bank, UPI gateway, or sync alerts.
 * Protected by optional AGENCY_WEBHOOK_SECRET header verification.
 */
export async function POST(req: NextRequest) {
  try {
    const webhookSecret = process.env.AGENCY_WEBHOOK_SECRET;
    if (webhookSecret) {
      const headerSecret = req.headers.get("x-agency-webhook-secret");
      if (headerSecret !== webhookSecret) {
        return NextResponse.json(
          { error: "Invalid webhook secret" },
          { status: 401 },
        );
      }
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 },
      );
    }

    const event = (body as { event?: string }).event || "unknown";
    const timestamp = new Date().toISOString();

    console.log(`[agency-webhook] Event: ${event} at ${timestamp}`, {
      event,
      payload: body,
    });

    switch (event) {
      case "ping":
        return NextResponse.json({ status: "ok", timestamp });

      case "payment.verified":
      case "payment.recorded":
        return NextResponse.json({
          status: "processed",
          event,
          receivedAt: timestamp,
        });

      default:
        return NextResponse.json({
          status: "received",
          event,
          receivedAt: timestamp,
        });
    }
  } catch (err) {
    console.error("[agency-webhook] Handler error:", err);
    return NextResponse.json(
      { error: "Internal webhook error" },
      { status: 500 },
    );
  }
}
