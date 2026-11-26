import { createFileRoute } from "@tanstack/react-router";
import { CustomerBenefits } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/benefits")({
  head: () => ({
    meta: [
      { title: "Offers & benefits — NR OPTICALS" },
      {
        name: "description",
        content: "NR OPTICALS customer account: view Care Plus 70% discounts and member-exclusive benefits.",
      },
      { property: "og:title", content: "Offers & benefits — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS customer account — offers & benefits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerBenefits,
});
