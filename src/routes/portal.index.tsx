import { createFileRoute } from "@tanstack/react-router";
import { CustomerOverview } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/")({
  head: () => ({
    meta: [
      { title: "My overview — NR OPTICALS" },
      {
        name: "description",
        content: "NR OPTICALS customer account: my overview with clearly labelled sample data.",
      },
      { property: "og:title", content: "My overview — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS customer account — my overview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerOverview,
});
