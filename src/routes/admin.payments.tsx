import { createFileRoute } from "@tanstack/react-router";
import { AdminPayments } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/payments")({
  head: () => ({
    meta: [
      { title: "Payments — NR OPTICALS Shop Manager" },
      { name: "description", content: "NR OPTICALS shop manager: payment history, transactions, and billing ledger." },
      { property: "og:title", content: "Payments — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS shop administration — payments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPayments,
});
