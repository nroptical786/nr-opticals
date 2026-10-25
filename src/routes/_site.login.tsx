import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck, User, Lock, Mail, KeyRound, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { DemoNotice } from "@/components/shared";
import { useStore } from "@/lib/store";
import { DEMO_CUSTOMER_ID } from "@/lib/demo-data";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_site/login")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Log in — OptiCare" },
      { name: "description", content: "Log in to your OptiCare account to view membership, visits, and optical power history." },
      { property: "og:title", content: "Log in — OptiCare" },
      { property: "og:description", content: "Access your OptiCare account." },
    ],
  }),
  component: LoginPage,
});

function ForgotPasswordDialog() {
  const { resetPassword } = useStore();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
      toast.success("Password reset link sent", {
        description: "Check your inbox for instructions to reset your password.",
      });
    } catch (err) {
      toast.error("Failed to process reset request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="text-xs font-semibold text-primary hover:underline focus:outline-hidden"
        >
          Forgot password?
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" /> Reset Your Password
          </DialogTitle>
          <DialogDescription>
            Enter your registered email address and we'll send you a secure link to reset your account password.
          </DialogDescription>
        </DialogHeader>

        {sent ? (
          <div className="space-y-4 py-4 text-center">
            <p className="text-sm font-medium text-foreground">
              A reset link was dispatched to <strong>{email}</strong>.
            </p>
            <p className="text-xs text-muted-foreground">
              In local demo mode, simulated password resets are logged to the audit log.
            </p>
          </div>
        ) : (
          <form onSubmit={handleReset} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email">Registered Email</Label>
              <Input
                id="reset-email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function LoginPage() {
  const { signIn } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    setError("");
    setLoading(true);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error: authErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authErr) throw authErr;

        // Fetch role from profile table
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .single();

        const role = profile?.role === "admin" ? "admin" : "customer";
        signIn(role, data.user.id);
        toast.success(`Welcome back, ${data.user.email}!`);
        navigate({ to: role === "admin" ? "/admin" : "/portal" });
        return;
      } catch (err: unknown) {
        setError((err as { message?: string }).message || "Invalid email or password");
        setLoading(false);
        return;
      }
    }

    // Fallback: Local demo simulation
    setLoading(false);
    if (email.toLowerCase().includes("admin")) {
      signIn("admin");
      toast.success("Signed in as Shop Administrator (Demo)");
      navigate({ to: "/admin" });
    } else {
      signIn("customer", DEMO_CUSTOMER_ID);
      toast.success("Signed in as Customer (Demo)");
      navigate({ to: "/portal" });
    }
  };

  return (
    <section className="container-page grid max-w-md py-10 sm:py-14">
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
          Welcome to Opti<span className="text-primary">Care</span>
        </h1>
        <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
          Sign in to access your vision checkups, spectacle prescriptions, and Care Plus membership.
        </p>
      </div>

      <form
        onSubmit={submit}
        noValidate
        className="mt-4 space-y-4 rounded-2xl border border-border bg-card p-6 shadow-xs"
      >
        <div className="space-y-1.5">
          <Label htmlFor="email" className="flex items-center gap-1.5 text-xs font-semibold">
            <Mail className="size-3.5 text-muted-foreground" /> Email Address
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="pw" className="flex items-center gap-1.5 text-xs font-semibold">
              <Lock className="size-3.5 text-muted-foreground" /> Password
            </Label>
            <ForgotPasswordDialog />
          </div>
          <Input
            id="pw"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <p className="rounded-lg bg-destructive/10 p-2.5 text-xs font-medium text-destructive" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={loading}>
          {loading ? "Signing in..." : "Log in"}
        </Button>

        <p className="text-center text-xs text-muted-foreground pt-1">
          New to OptiCare?{" "}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </form>

      <div className="mt-8 space-y-3">
        <DemoNotice>
          {isSupabaseConfigured
            ? "Supabase Authentication is live. Enter your credentials or use the demo buttons below for instant role preview."
            : "Demo mode: Explore both customer and shop manager roles instantly below."}
        </DemoNotice>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            variant="outline"
            className="border-border hover:bg-secondary justify-start text-xs font-medium"
            onClick={() => {
              signIn("customer", DEMO_CUSTOMER_ID);
              navigate({ to: "/portal" });
            }}
          >
            <User className="mr-2 size-4 text-primary" />
            <span>Customer Portal</span>
          </Button>
          <Button
            variant="outline"
            className="border-border hover:bg-secondary justify-start text-xs font-medium"
            onClick={() => {
              signIn("admin");
              navigate({ to: "/admin" });
            }}
          >
            <ShieldCheck className="mr-2 size-4 text-primary" />
            <span>Shop Admin</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
