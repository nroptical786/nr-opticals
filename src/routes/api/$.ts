import { createFileRoute } from "@tanstack/react-router";

// All /api/* endpoints (sign-in, payments, QR activation, legal, admin) are served by the
// app's API router. Each endpoint verifies the caller itself.
async function handle({ request }: { request: Request }): Promise<Response> {
  const { handleApiRequest } = await import("@/lib/server-api.server");
  const res = await handleApiRequest(request);
  return (
    res ??
    new Response(JSON.stringify({ success: false, error: "Not found" }), {
      status: 404,
      headers: { "content-type": "application/json" },
    })
  );
}

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      GET: handle,
      POST: handle,
      PATCH: handle,
      PUT: handle,
      DELETE: handle,
      OPTIONS: handle,
    },
  },
});
