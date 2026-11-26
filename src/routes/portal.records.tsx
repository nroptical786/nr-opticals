import { createFileRoute } from "@tanstack/react-router";
import { CustomerRecords } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/records")({
  head: () => ({
    meta: [
      { title: "My eye records — NR OPTICALS" },
      {
        name: "description",
        content: "NR OPTICALS customer account: historical vision checkups, spectacle lens powers, and prescription vault.",
      },
      { property: "og:title", content: "My eye records — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS customer account — my eye records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerRecords,
});
