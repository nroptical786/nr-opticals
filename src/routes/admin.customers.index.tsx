import { createFileRoute } from "@tanstack/react-router";
import { AdminCustomers } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/customers/")({
  head: () => ({
    meta: [
      { title: "Customers — OptiCare Shop Manager" },
      { name: "description", content: "OptiCare shop manager: customers using sample records." },
      { property: "og:title", content: "Customers — OptiCare" },
      { property: "og:description", content: "OptiCare shop administration — customers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminCustomers,
});
