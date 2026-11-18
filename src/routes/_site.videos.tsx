import { createFileRoute } from "@tanstack/react-router";
import { SectionTitle, VideoGrid } from "@/components/public-sections";

export const Route = createFileRoute("/_site/videos")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Eye-care videos — NR OPTICALS" },
      {
        name: "description",
        content: "Short videos on eye care, lens cleaning and choosing frames from NR OPTICALS.",
      },
      { property: "og:title", content: "Eye-care videos — NR OPTICALS" },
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
