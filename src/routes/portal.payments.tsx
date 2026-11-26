import { createFileRoute } from "@tanstack/react-router";
import { CustomerPayments } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/payments")({
  head: () => ({
    meta: [
      { title: "Payment history — NR OPTICALS" },
      {
        name: "description",
        content: "NR OPTICALS customer account: membership subscription payments and store purchase history.",
      },
      { property: "og:title", content: "Payment history — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS customer account — payment history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerPayments,
});
