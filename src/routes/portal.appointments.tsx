import { createFileRoute } from "@tanstack/react-router";
import { CustomerAppointments } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/appointments")({
  head: () => ({
    meta: [
      { title: "Appointments — NR OPTICALS" },
      {
        name: "description",
        content: "NR OPTICALS customer account: appointments with clearly labelled sample data.",
      },
      { property: "og:title", content: "Appointments — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS customer account — appointments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerAppointments,
});
