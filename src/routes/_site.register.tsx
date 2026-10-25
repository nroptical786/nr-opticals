import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DemoNotice } from "@/components/shared";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_site/register")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Create account — OptiCare" },
      { name: "description", content: "Create an OptiCare account and join the ₹10/month membership." },
      { property: "og:title", content: "Create account — OptiCare" },
      { property: "og:description", content: "Join OptiCare." },
    ],
  }),
  component: RegisterPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{8,}$/, "Enter a valid phone number"),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
});
type F = z.infer<typeof schema>;

function RegisterPage() {
  const { addCustomer, signIn } = useStore();
  const navigate = useNavigate();
  const [f, setF] = useState<F>({ name: "", phone: "", email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof F, string>>>({});
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(f);
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message])));
      return;
    }
    setErrors({});
    const id = addCustomer({ name: r.data.name, phone: r.data.phone, email: r.data.email, city: "" });
    signIn("customer", id);
    toast.success("Demo account created", { description: "This account lasts until you refresh the page." });
    navigate({ to: "/portal" });
  };
  const field = (k: keyof F, label: string, type = "text") => (
    <div className="space-y-1.5">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} type={type} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!errors[k]} />
      {errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>}
    </div>
  );
  return (
    <section className="container-page grid max-w-md py-14">
      <h1 className="text-3xl font-semibold">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">Keep your lens power history and member benefits in one place.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-2xl border bg-card p-6 shadow-card">
        {field("name", "Full name")}{field("phone", "Phone")}{field("email", "Email", "email")}{field("password", "Password", "password")}
        <Button type="submit" className="w-full">Create account</Button>
        <p className="text-center text-sm text-muted-foreground">Already a member? <Link to="/login" className="font-semibold text-sky hover:underline">Log in</Link></p>
      </form>
      <div className="mt-4"><DemoNotice /></div>
    </section>
  );
}
