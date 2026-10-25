import { createFileRoute } from "@tanstack/react-router";
import { MembershipCard, SectionTitle } from "@/components/public-sections";

export const Route = createFileRoute("/_site/membership")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Membership ₹10/month — OptiCare" },
      { name: "description", content: "Join OptiCare membership for ₹10 a month: free checkups, member offers and saved eye records." },
      { property: "og:title", content: "Membership ₹10/month — OptiCare" },
      { property: "og:description", content: "Free checkups, member offers and saved eye records for ₹10/month." },
    ],
  }),
  component: () => (
    <section className="container-page py-14 text-center">
      <div className="mx-auto max-w-2xl"><SectionTitle eyebrow="Membership" title="One simple plan" text="Low monthly fee, real benefits, cancel anytime from your account." /></div>
      <MembershipCard />
    </section>
  ),
});
