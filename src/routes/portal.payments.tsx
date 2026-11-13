import { createFileRoute } from "@tanstack/react-router";
import { CustomerPayments } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/payments")({
  head: () => ({
    meta: [
      { title: "Payment history — OptiCare" },
      {
        name: "description",
        content: "OptiCare customer account: payment history with clearly labelled sample data.",
      },
      { property: "og:title", content: "Payment history — OptiCare" },
      { property: "og:description", content: "OptiCare customer account — payment history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerPayments,
});
