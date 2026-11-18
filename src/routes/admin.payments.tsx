import { createFileRoute } from "@tanstack/react-router";
import { AdminPayments } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/payments")({
  head: () => ({
    meta: [
      { title: "Payments — OptiCare Shop Manager" },
      { name: "description", content: "OptiCare shop manager: payments using sample records." },
      { property: "og:title", content: "Payments — OptiCare" },
      { property: "og:description", content: "OptiCare shop administration — payments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPayments,
});
