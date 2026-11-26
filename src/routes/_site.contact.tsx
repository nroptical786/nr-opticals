import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Clock,
  Mail,
  MapPin,
  Phone,
  MessageSquare,
  ExternalLink,
  CalendarCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SectionTitle } from "@/components/public-sections";
import { useStore } from "@/lib/store";
import { apiFetch } from "@/lib/api-fetch";

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Contact & Location — NR OPTICALS" },
      {
        name: "description",
        content:
          "Find NR OPTICALS, opening hours, phone, WhatsApp and directions. Book an eye checkup.",
      },
      { property: "og:title", content: "Contact & Location — NR OPTICALS" },
      {
        property: "og:description",
        content: "Opening hours, address, WhatsApp, and contact details.",
      },
    ],
  }),
  component: ContactPage,
});

interface ContactFormErrors {
  name?: string;
  phone?: string;
}

function ContactPage() {
  const { settings } = useStore();
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", preferredTime: "", notes: "" });
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const cleanPhone = settings.phone.replace(/[^0-9]/g, "");
  const whatsappUrl = `https://wa.me/91${cleanPhone.slice(-10)}?text=${encodeURIComponent(
    "Hi NR OPTICALS, I would like to inquire about an eye checkup or eyewear.",
  )}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: ContactFormErrors = {};
    if (form.name.trim().length < 2) err.name = "Please enter your name";
    if (!/^[+\d][\d\s-]{8,}$/.test(form.phone.trim())) err.phone = "Enter a valid phone number";
    setErrors(err);
    if (Object.keys(err).length) return;

    // Save the request in the shop's records; only confirm once it is saved.
    setSending(true);
    try {
      const res = await apiFetch("/api/checkup-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          preferredTime: form.preferredTime,
          notes: form.notes,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error || "Your request was not sent. Please call or WhatsApp us.");
        return;
      }
    } catch {
      toast.error("No connection. Please call or WhatsApp us.");
      return;
    } finally {
      setSending(false);
    }

    setSubmitted(true);
    toast.success("Checkup request received!", {
      description: `We will call you at ${form.phone} to confirm your slot time.`,
    });
    setForm({ name: "", phone: "", preferredTime: "", notes: "" });
  };

  return (
    <section className="container-page py-10 sm:py-14">
      <SectionTitle eyebrow="Visit or Reach Us" title="Contact & Store Location" />

      {/* Quick Mobile Action Bar */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:hidden">
        <Button
          asChild
          size="lg"
          className="rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-xs"
        >
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <MessageSquare className="mr-1.5 size-4" /> WhatsApp
          </a>
        </Button>
        <Button asChild size="lg" variant="outline" className="rounded-2xl font-semibold shadow-xs">
          <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>
            <Phone className="mr-1.5 size-4 text-primary" /> Call Store
          </a>
        </Button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Store Details & Hours */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
            <div className="flex items-start gap-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <MapPin className="size-4.5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Store Location
                </p>
                <p className="mt-1 font-semibold text-foreground text-sm">{settings.shopName}</p>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                  {settings.address}
                </p>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(settings.mapQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center text-xs font-medium text-primary hover:underline"
                >
                  Get Directions in Google Maps <ExternalLink className="ml-1 size-3" />
                </a>
              </div>
            </div>

            <div className="border-t border-border/60 pt-4 flex items-start gap-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Clock className="size-4.5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Opening Hours
                </p>
                <p className="mt-1 text-xs text-foreground font-medium leading-relaxed">
                  {settings.hours}
                </p>
              </div>
            </div>

            <div className="border-t border-border/60 pt-4 flex items-start gap-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Phone className="size-4.5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Phone & WhatsApp
                </p>
                <div className="mt-1 flex flex-wrap gap-3 text-xs">
                  <a
                    href={`tel:${settings.phone.replace(/\s/g, "")}`}
                    className="font-semibold text-primary hover:underline"
                  >
                    {settings.phone}
                  </a>
                  <span className="text-muted-foreground">·</span>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-emerald-600 hover:underline"
                  >
                    Chat on WhatsApp
                  </a>
                </div>
              </div>
            </div>

            <div className="border-t border-border/60 pt-4 flex items-start gap-3.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Mail className="size-4.5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Email Inquiry
                </p>
                <a
                  href={`mailto:${settings.email}`}
                  className="mt-1 block text-xs font-medium text-foreground hover:underline"
                >
                  {settings.email}
                </a>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border/80 shadow-xs">
            <iframe
              title="NR OPTICALS Shop Map"
              loading="lazy"
              className="h-64 w-full border-0"
              src={`https://www.google.com/maps?q=${encodeURIComponent(settings.mapQuery)}&output=embed`}
            />
          </div>
        </div>

        {/* Checkup Booking Request Form */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5 mb-2">
            <CalendarCheck className="size-5 text-primary" />
            <h3 className="font-sans text-lg font-bold text-foreground">Request an Eye Checkup</h3>
          </div>
          <p className="text-xs text-muted-foreground mb-6">
            Leave your contact details and preferred time. Our optometrist will hold a slot for your
            computerized vision examination.
          </p>

          {submitted ? (
            <div className="rounded-2xl bg-emerald-50 p-6 text-center dark:bg-emerald-950/20">
              <p className="font-bold text-emerald-800 dark:text-emerald-300">
                Appointment Request Sent!
              </p>
              <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                We have registered your checkup request and will contact you shortly to confirm.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => setSubmitted(false)}
              >
                Send Another Request
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold">
                  Your Full Name *
                </Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Ramesh Kumar"
                  aria-invalid={!!errors.name}
                  className="rounded-xl h-11"
                />
                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs font-semibold">
                  Mobile Number *
                </Label>
                <Input
                  id="phone"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="e.g. 90000 00000"
                  aria-invalid={!!errors.phone}
                  className="rounded-xl h-11"
                />
                {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="time" className="text-xs font-semibold">
                  Preferred Date / Time Slot (optional)
                </Label>
                <Input
                  id="time"
                  value={form.preferredTime}
                  onChange={(e) => setForm({ ...form, preferredTime: e.target.value })}
                  placeholder="e.g. Tomorrow 5:30 PM"
                  className="rounded-xl h-11"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes" className="text-xs font-semibold">
                  Special Notes / Frame Requirements
                </Label>
                <Textarea
                  id="notes"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g. Headaches after computer use, interested in blue-cut anti-glare lenses..."
                  className="rounded-xl min-h-[90px]"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={sending}
                className="w-full rounded-xl font-semibold shadow-xs bg-primary hover:bg-primary/90 text-primary-foreground h-12"
              >
                Submit Checkup Request
              </Button>

              <p className="text-[11px] text-center text-muted-foreground">
                Free vision checkup for Care Plus ₹20/month members. Non-members charged standard
                ₹150 store rate.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
