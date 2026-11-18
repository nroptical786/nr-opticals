import { createFileRoute } from "@tanstack/react-router";
import { CustomerBenefits } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/benefits")({
  head: () => ({
    meta: [
      { title: "Offers & benefits — OptiCare" },
      {
        name: "description",
        content: "OptiCare customer account: offers & benefits with clearly labelled sample data.",
      },
      { property: "og:title", content: "Offers & benefits — OptiCare" },
      { property: "og:description", content: "OptiCare customer account — offers & benefits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerBenefits,
});
