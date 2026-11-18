import { createFileRoute } from "@tanstack/react-router";
import { OffersGrid, SectionTitle } from "@/components/public-sections";

export const Route = createFileRoute("/_site/offers")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Offers — NR OPTICALS" },
      {
        name: "description",
        content: "Current NR OPTICALS offers on frames, lenses and eye checkups.",
      },
      { property: "og:title", content: "Offers — NR OPTICALS" },
      { property: "og:description", content: "Current offers on frames, lenses and eye checkups." },
    ],
  }),
  component: () => (
    <section className="container-page py-14">
      <SectionTitle
        eyebrow="Offers"
        title="Deals for you"
        text="Offers marked “Members” need an active NR OPTICALS membership."
      />
      <OffersGrid />
    </section>
  ),
});
