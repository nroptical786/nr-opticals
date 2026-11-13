import { createFileRoute } from "@tanstack/react-router";
import { AdminVideos } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/videos")({
  head: () => ({
    meta: [
      { title: "Manage videos — OptiCare Shop Manager" },
      {
        name: "description",
        content: "OptiCare shop manager: manage videos using sample records.",
      },
      { property: "og:title", content: "Manage videos — OptiCare" },
      { property: "og:description", content: "OptiCare shop administration — manage videos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminVideos,
});
