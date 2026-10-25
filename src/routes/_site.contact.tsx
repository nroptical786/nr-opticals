import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SectionTitle } from "@/components/public-sections";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Contact & location — OptiCare" },
      { name: "description", content: "Find OptiCare, opening hours, phone and email. Send us a checkup request." },
      { property: "og:title", content: "Contact & location — OptiCare" },
      { property: "og:description", content: "Opening hours, address and contact details." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { settings } = useStore();
  const [form, setForm] = useState({ name: "", phone: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.name.trim().length < 2) err.name = "Please enter your name";
    if (!/^[+\d][\d\s-]{8,}$/.test(form.phone.trim())) err.phone = "Enter a valid phone number";
    setErrors(err);
    if (Object.keys(err).length) return;
    toast.info("Demo only — message not sent", { description: `Please call ${settings.phone} to book for now.` });
    setForm({ name: "", phone: "", message: "" });
  };
  const items = [
    { icon: MapPin, label: settings.address }, { icon: Clock, label: settings.hours },
    { icon: Phone, label: settings.phone, href: `tel:${settings.phone.replace(/\s/g, "")}` },
    { icon: Mail, label: settings.email, href: `mailto:${settings.email}` },
  ];
  return (
    <section className="container-page py-14">
      <SectionTitle eyebrow="Contact" title="Visit or reach us" />
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <ul className="space-y-3 rounded-2xl border bg-card p-6 shadow-card">
            {items.map((i) => (
              <li key={i.label} className="flex gap-3 text-sm">
                <i.icon className="mt-0.5 size-4 shrink-0 text-sky" />
                {i.href ? <a className="hover:underline" href={i.href}>{i.label}</a> : i.label}
              </li>
            ))}
          </ul>
          <iframe title="Map" loading="lazy" className="h-72 w-full rounded-2xl border"
            src={`https://www.google.com/maps?q=${encodeURIComponent(settings.mapQuery)}&output=embed`} />
        </div>
        <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border bg-card p-6 shadow-card">
          <h3 className="font-sans text-lg font-bold">Request a checkup</h3>
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!errors.name} />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-invalid={!!errors.phone} />
            {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="msg">Preferred time (optional)</Label>
            <Textarea id="msg" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <Button type="submit" className="w-full">Send request</Button>
          <p className="text-xs text-muted-foreground">Requests are not delivered yet in this demo.</p>
        </form>
      </div>
    </section>
  );
}
