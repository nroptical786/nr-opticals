import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DemoNotice } from "@/components/shared";
import { useStore } from "@/lib/store";
import { DEMO_CUSTOMER_ID } from "@/lib/demo-data";

export const Route = createFileRoute("/_site/login")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Log in — OptiCare" },
      { name: "description", content: "Log in to your OptiCare account to see membership, visits and lens power history." },
      { property: "og:title", content: "Log in — OptiCare" },
      { property: "og:description", content: "Access your OptiCare account." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    setError("");
    toast.info("Accounts aren't connected yet", { description: "Use one of the demo buttons below to explore." });
  };
  return (
    <section className="container-page grid max-w-md py-14">
      <h1 className="text-3xl font-semibold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">Log in to view your membership and eye records.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4 rounded-2xl border bg-card p-6 shadow-card">
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="pw">Password</Label>
          <Input id="pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" className="w-full">Log in</Button>
        <p className="text-center text-sm text-muted-foreground">New here? <Link to="/register" className="font-semibold text-sky hover:underline">Create an account</Link></p>
      </form>
      <div className="mt-6 space-y-3">
        <DemoNotice>Real sign-in isn't switched on yet. Try the app with sample accounts:</DemoNotice>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="outline" onClick={() => { signIn("customer", DEMO_CUSTOMER_ID); navigate({ to: "/portal" }); }}><User /> Demo customer</Button>
          <Button variant="outline" onClick={() => { signIn("admin"); navigate({ to: "/admin" }); }}><ShieldCheck /> Demo shop admin</Button>
        </div>
      </div>
    </section>
  );
}
