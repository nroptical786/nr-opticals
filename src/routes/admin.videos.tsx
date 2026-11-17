import { createFileRoute } from "@tanstack/react-router";
import { AdminVideos } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/videos")({
  head: () => ({
    meta: [
      { title: "Manage videos — NR OPTICALS Shop Manager" },
      {
        name: "description",
        content: "NR OPTICALS shop manager: manage videos using sample records.",
      },
      { property: "og:title", content: "Manage videos — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS shop administration — manage videos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminVideos,
});
