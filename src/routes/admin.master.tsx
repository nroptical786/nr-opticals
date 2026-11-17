import { createFileRoute } from "@tanstack/react-router";
import { MasterAdminControlCenter } from "@/components/manager/master-admin-pages";

export const Route = createFileRoute("/admin/master")({
  head: () => ({
    meta: [
      { title: "Master Admin Control Center — NR OPTICALS" },
      {
        name: "description",
        content:
          "NR OPTICALS application governance, role-based access, and security audit control center.",
      },
      { property: "og:title", content: "Master Admin Control Center — NR OPTICALS" },
      {
        property: "og:description",
        content: "NR OPTICALS application governance and security control center.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MasterAdminControlCenter,
});
