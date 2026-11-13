import { createFileRoute } from "@tanstack/react-router";
import { OffersGrid, SectionTitle } from "@/components/public-sections";

export const Route = createFileRoute("/_site/offers")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Offers — OptiCare" },
      {
        name: "description",
        content: "Current OptiCare offers on frames, lenses and eye checkups.",
      },
      { property: "og:title", content: "Offers — OptiCare" },
      { property: "og:description", content: "Current offers on frames, lenses and eye checkups." },
    ],
  }),
  component: () => (
    <section className="container-page py-14">
      <SectionTitle
        eyebrow="Offers"
        title="Deals for you"
        text="Offers marked “Members” need an active OptiCare membership."
      />
      <OffersGrid />
    </section>
  ),
});
