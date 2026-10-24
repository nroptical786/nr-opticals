import { createFileRoute } from "@tanstack/react-router";
import { SectionTitle, VideoGrid } from "@/components/public-sections";

export const Route = createFileRoute("/_site/videos")({
  head: () => ({
    meta: [
      { title: "Eye-care videos — OptiCare" },
      { name: "description", content: "Short videos on eye care, lens cleaning and choosing frames from OptiCare." },
      { property: "og:title", content: "Eye-care videos — OptiCare" },
      { property: "og:description", content: "Short videos on eye care and choosing frames." },
    ],
  }),
  component: () => (
    <section className="container-page py-14">
      <SectionTitle eyebrow="Videos" title="Learn about eye care" />
      <VideoGrid />
    </section>
  ),
});
