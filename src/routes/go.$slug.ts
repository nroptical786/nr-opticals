import { createFileRoute } from "@tanstack/react-router";

// Permanent public redirect route for dynamic QR codes (e.g. /go/optical)
// Any scan or visit performs an instant server-side HTTP 302 redirect to the latest configured destination.
export const Route = createFileRoute("/go/$slug")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { handleDynamicQrRedirect } = await import("@/lib/server-api.server");
        return await handleDynamicQrRedirect(request, params.slug || "optical");
      },
      HEAD: async ({ request, params }) => {
        const { handleDynamicQrRedirect } = await import("@/lib/server-api.server");
        return await handleDynamicQrRedirect(request, params.slug || "optical");
      },
    },
  },
  loader: async ({ params }) => {
    if (typeof window !== "undefined") {
      window.location.replace(`/api/go/${params.slug || "optical"}`);
    }
  },
  component: () => null,
});
