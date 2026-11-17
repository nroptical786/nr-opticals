import { Link, createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SectionTitle, ServicesGrid } from "@/components/public-sections";

export const Route = createFileRoute("/_site/services")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Services — NR OPTICALS" },
      {
        name: "description",
        content: "Eye checkups, frames, lenses, contact lenses and repairs at NR OPTICALS.",
      },
      { property: "og:title", content: "Services — NR OPTICALS" },
      {
        property: "og:description",
        content: "Eye checkups, frames, lenses, contact lenses and repairs.",
      },
    ],
  }),
  component: () => (
    <section className="container-page py-14">
      <SectionTitle
        eyebrow="Services"
        title="Eye checkups & optical services"
        text="Walk in or book ahead. Our staff record your eye test results so your next pair is quicker to make."
      />
      <ServicesGrid />
      <div className="mt-10 rounded-2xl border bg-sky-soft p-6 sm:flex sm:items-center sm:justify-between">
        <p className="font-semibold">Need a checkup? We usually see walk-ins within 15 minutes.</p>
        <Button className="mt-4 sm:mt-0" asChild>
          <Link to="/contact">Contact & location</Link>
        </Button>
      </div>
    </section>
  ),
});
