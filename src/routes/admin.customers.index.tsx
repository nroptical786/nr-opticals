import { createFileRoute } from "@tanstack/react-router";
import { AdminCustomers } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/customers/")({
  head: () => ({
    meta: [
      { title: "Customers — NR OPTICALS Shop Manager" },
      { name: "description", content: "NR OPTICALS shop manager: customer directory and optical records." },
      { property: "og:title", content: "Customers — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS shop administration — customers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminCustomers,
});
