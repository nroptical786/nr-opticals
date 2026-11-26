import { createFileRoute } from "@tanstack/react-router";
import { AdminOverview } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Shop overview — NR OPTICALS Shop Manager" },
      {
        name: "description",
        content: "NR OPTICALS shop manager: real-time shop overview and operational analytics.",
      },
      { property: "og:title", content: "Shop overview — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS shop administration — shop overview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminOverview,
});
