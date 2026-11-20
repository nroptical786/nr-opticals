import { createFileRoute } from "@tanstack/react-router";

// Razorpay webhook endpoint. The signature (HMAC-SHA256 of the raw body with
// RAZORPAY_WEBHOOK_SECRET) is verified before anything is written.
export const Route = createFileRoute("/api/public/webhooks/razorpay")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleApiRequest } = await import("@/lib/server-api.server");
        const url = new URL(request.url);
        url.pathname = "/api/webhooks/razorpay";
        const forwarded = new Request(url.toString(), {
          method: "POST",
          headers: request.headers,
          body: await request.text(),
        });
        const res = await handleApiRequest(forwarded);
        return res ?? new Response("Not found", { status: 404 });
      },
    },
  },
});
