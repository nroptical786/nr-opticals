import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import { User, Phone, Mail, Lock, CheckSquare, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DemoNotice } from "@/components/shared";
import { useStore } from "@/lib/store";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_site/register")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Create account — OptiCare" },
      {
        name: "description",
        content:
          "Create an OptiCare account to view spectacle prescriptions and join the ₹20/month membership.",
      },
      { property: "og:title", content: "Create account — OptiCare" },
      { property: "og:description", content: "Join OptiCare." },
    ],
  }),
  component: RegisterPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name (at least 2 characters)").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{8,15}$/, "Enter a valid phone number with country/area code"),
  email: z.string().trim().email("Enter a valid email address"),
  city: z.string().trim().optional(),
  password: z.string().min(8, "Use at least 8 characters with a mix of letters and numbers"),
  agreeTerms: z
    .boolean()
    .refine((val) => val === true, "You must agree to the Terms and Privacy Policy"),
});

type FormData = z.infer<typeof schema>;

function RegisterPage() {
  const { addCustomer, signIn } = useStore();
  const navigate = useNavigate();
  const [f, setF] = useState<FormData>({
    name: "",
    phone: "",
    email: "",
    city: "",
    password: "",
    agreeTerms: true,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = schema.safeParse(f);
    if (!result.success) {
      const issueMap: Partial<Record<keyof FormData, string>> = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof FormData;
        issueMap[field] = issue.message;
      });
      setErrors(issueMap);
      return;
    }
    setErrors({});
    setLoading(true);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error: authErr } = await supabase.auth.signUp({
          email: result.data.email,
          password: result.data.password,
          options: {
            data: {
              name: result.data.name,
              phone: result.data.phone,
              city: result.data.city || "",
              role: "customer", // Strict client boundary: always 'customer'
            },
          },
        });
        if (authErr) throw authErr;

        if (data.user) {
          await supabase.from("profiles").insert({
            id: data.user.id,
            name: result.data.name,
            phone: result.data.phone,
            email: result.data.email,
            city: result.data.city || "",
            role: "customer",
          });
          signIn("customer", data.user.id);
          toast.success("Account created successfully!");
          navigate({ to: "/portal" });
          return;
        }
      } catch (err: unknown) {
        toast.error((err as { message?: string }).message || "Registration failed");
        setLoading(false);
        return;
      }
    }

    // Local state fallback
    setLoading(false);
    const id = addCustomer({
      name: result.data.name,
      phone: result.data.phone,
      email: result.data.email,
      city: result.data.city || "",
    });
    signIn("customer", id);
    toast.success("Welcome to OptiCare!", {
      description: "Your customer account and ₹20/month membership have been initialized.",
    });
    navigate({ to: "/portal" });
  };

  return (
    <section className="container-page grid max-w-lg py-10 sm:py-12">
      <div className="flex flex-col items-center text-center mb-2">
        <Link to="/" className="group mb-4">
          <div className="flex size-20 items-center justify-center rounded-[22px] bg-white p-2.5 shadow-lg ring-1 ring-black/5 dark:bg-card transition-transform group-hover:scale-105">
            <img
              src="/opticare-logo.png"
              alt="OptiCare"
              className="size-full object-contain"
              width={80}
              height={80}
            />
          </div>
        </Link>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Create your Opti<span className="text-primary">Care</span> account
        </h1>
        <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
          Track your spectacle powers, checkup history, and access ₹20/month member perks.
        </p>
      </div>

      <form
        onSubmit={submit}
        noValidate
        className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs"
      >
        <div className="space-y-1.5">
          <Label htmlFor="name" className="flex items-center gap-1.5 text-xs font-semibold">
            <User className="size-3.5 text-muted-foreground" /> Full Name
          </Label>
          <Input
            id="name"
            placeholder="e.g. Priya Sharma"
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            aria-invalid={!!errors.name}
          />
          {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="phone" className="flex items-center gap-1.5 text-xs font-semibold">
              <Phone className="size-3.5 text-muted-foreground" /> Phone Number
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+91 98450 11223"
              value={f.phone}
              onChange={(e) => setF({ ...f, phone: e.target.value })}
              aria-invalid={!!errors.phone}
            />
            {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="city" className="text-xs font-semibold">
              City / Location
            </Label>
            <Input
              id="city"
              placeholder="e.g. Bengaluru"
              value={f.city}
              onChange={(e) => setF({ ...f, city: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email" className="flex items-center gap-1.5 text-xs font-semibold">
            <Mail className="size-3.5 text-muted-foreground" /> Email Address
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="priya@example.com"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
            aria-invalid={!!errors.email}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className="flex items-center gap-1.5 text-xs font-semibold">
            <Lock className="size-3.5 text-muted-foreground" /> Password
          </Label>
          <Input
            id="password"
            type="password"
            placeholder="At least 8 characters"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
            aria-invalid={!!errors.password}
          />
          {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
        </div>

        <div className="pt-1">
          <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={f.agreeTerms}
              onChange={(e) => setF({ ...f, agreeTerms: e.target.checked })}
              className="mt-0.5 rounded-sm border-input text-primary focus:ring-primary"
            />
            <span>
              I agree to the{" "}
              <Link to="/terms" className="text-primary hover:underline" target="_blank">
                Terms of Service
              </Link>{" "}
              and acknowledge the{" "}
              <Link to="/privacy" className="text-primary hover:underline" target="_blank">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.agreeTerms && (
            <p className="mt-1 text-xs text-destructive">{errors.agreeTerms}</p>
          )}
        </div>

        <Button
          type="submit"
          className="w-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
          disabled={loading}
        >
          {loading ? "Creating Account..." : "Create Account & Join ₹20 Plan"}
        </Button>

        <p className="text-center text-xs text-muted-foreground pt-1">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Log in here
          </Link>
        </p>
      </form>

      <div className="mt-6">
        <DemoNotice>
          Public registration strictly creates customer accounts. Shop administration access
          requires backend authorization and cannot be self-registered.
        </DemoNotice>
      </div>
    </section>
  );
}
