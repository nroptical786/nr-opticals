import { createFileRoute } from "@tanstack/react-router";
import { AdminSettings } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "Shop settings — NR OPTICALS Shop Manager" },
      {
        name: "description",
        content: "NR OPTICALS shop manager: shop configuration, store hours, and system parameters.",
      },
      { property: "og:title", content: "Shop settings — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS shop administration — shop settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSettings,
});
