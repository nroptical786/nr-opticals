import { createFileRoute } from "@tanstack/react-router";
import { MasterAdminControlCenter } from "@/components/manager/master-admin-pages";

export const Route = createFileRoute("/admin/master")({
  head: () => ({
    meta: [
      { title: "Master Admin Control Center — OptiCare" },
      {
        name: "description",
        content:
          "OptiCare application governance, role-based access, and security audit control center.",
      },
      { property: "og:title", content: "Master Admin Control Center — OptiCare" },
      {
        property: "og:description",
        content: "OptiCare application governance and security control center.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MasterAdminControlCenter,
});
