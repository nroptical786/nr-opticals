import { createFileRoute } from "@tanstack/react-router";
import { MasterPartnershipRevenueView } from "@/components/manager/master-admin-pages";

export const Route = createFileRoute("/admin/partnership")({
  head: () => ({
    meta: [
      { title: "Partnership & Revenue — NR OPTICALS Shop Manager" },
      {
        name: "description",
        content: "NR OPTICALS partnership revenue sharing and commercial ledger.",
      },
      { property: "og:title", content: "Partnership & Revenue — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS partnership allocation and revenue management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MasterPartnershipRevenueView,
});
