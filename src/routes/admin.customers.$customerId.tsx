import { createFileRoute } from "@tanstack/react-router";
import { AdminCustomerDetail } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/customers/$customerId")({
  head: () => ({
    meta: [
      { title: "Customer records — NR OPTICALS Shop Manager" },
      { name: "description", content: "Customer profile and complete optical record history." },
      { property: "og:title", content: "Customer records — NR OPTICALS" },
      { property: "og:description", content: "Customer profile and administrative records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Detail,
});
function Detail() {
  const { customerId } = Route.useParams();
  return <AdminCustomerDetail customerId={customerId} />;
}
