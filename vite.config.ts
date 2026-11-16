// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";

/**
 * Connect middleware for Vite local development.
 * Dispatches all /api/* routes directly to handleApiRequest, matching production server runtime.
 */
function devApiMiddlewarePlugin(): Plugin {
  return {
    name: "dev-api-middleware",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith("/api/")) {
          return next();
        }

        try {
          const { handleApiRequest } = await import("./src/lib/server-api");
          const protocol = req.headers["x-forwarded-proto"] || "http";
          const host = req.headers["x-forwarded-host"] || req.headers["host"] || "localhost";
          const fullUrl = new URL(req.url, `${protocol}://${host}`);

          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (Array.isArray(value)) {
              for (const v of value) headers.append(key, v);
            } else if (value !== undefined) {
              headers.set(key, value);
            }
          }

          let body: Buffer | undefined;
          if (req.method !== "GET" && req.method !== "HEAD") {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : (chunk as Buffer));
            }
            body = Buffer.concat(chunks);
          }

          const reqInit: RequestInit = {
            method: req.method || "GET",
            headers,
          };
          if (body && body.length > 0) {
            reqInit.body = body as unknown as BodyInit;
            (reqInit as Record<string, unknown>)["duplex"] = "half";
          }

          const webReq = new Request(fullUrl.toString(), reqInit);

          const apiRes = await handleApiRequest(webReq, process.env);
          if (!apiRes) {
            return next();
          }

          res.statusCode = apiRes.status;
          apiRes.headers.forEach((val, key) => {
            res.setHeader(key, val);
          });
          const arrayBuffer = await apiRes.arrayBuffer();
          res.end(Buffer.from(arrayBuffer));
        } catch (err) {
          console.error("Vite dev API middleware error:", err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify({ success: false, error: (err as Error).message }));
          }
        }
      });
    },
  };
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    plugins: [devApiMiddlewarePlugin()],
  },
});
