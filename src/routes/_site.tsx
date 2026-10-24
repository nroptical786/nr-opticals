import { useState } from "react";
import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/shared";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_site")({ component: SiteLayout });

const nav = [
  { to: "/services", label: "Services" },
  { to: "/offers", label: "Offers" },
  { to: "/membership", label: "Membership" },
  { to: "/videos", label: "Videos" },
  { to: "/contact", label: "Contact" },
] as const;

function AccountButtons({ onNav }: { onNav?: () => void }) {
  const { role } = useStore();
  if (role === "customer") return <Button asChild onClick={onNav}><Link to="/portal">My account</Link></Button>;
  if (role === "admin") return <Button asChild onClick={onNav}><Link to="/admin">Admin dashboard</Link></Button>;
  return (
    <>
      <Button variant="ghost" asChild onClick={onNav}><Link to="/login">Log in</Link></Button>
      <Button asChild onClick={onNav}><Link to="/register">Join for ₹10</Link></Button>
    </>
  );
}

function SiteLayout() {
  const [open, setOpen] = useState(false);
  const { settings } = useStore();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                activeProps={{ className: "text-foreground" }}>{n.label}</Link>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex"><AccountButtons /></div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu"><Menu /></Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <nav className="mt-8 flex flex-col gap-1">
                <Link to="/" onClick={() => setOpen(false)} className="rounded-md px-3 py-3 font-medium hover:bg-muted">Home</Link>
                {nav.map((n) => (
                  <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-md px-3 py-3 font-medium hover:bg-muted">{n.label}</Link>
                ))}
              </nav>
              <div className="mt-6 flex flex-col gap-2 px-3"><AccountButtons onNav={() => setOpen(false)} /></div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t bg-secondary/60">
        <div className="container-page grid gap-8 py-10 text-sm sm:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-3 text-muted-foreground">{settings.tagline}</p>
          </div>
          <div className="space-y-1 text-muted-foreground">
            <p className="font-semibold text-foreground">Visit us</p>
            <p>{settings.address}</p><p>{settings.hours}</p>
          </div>
          <div className="space-y-1 text-muted-foreground">
            <p className="font-semibold text-foreground">Contact</p>
            <p>{settings.phone}</p><p>{settings.email}</p>
          </div>
        </div>
        <div className="container-page flex flex-col justify-between gap-1 border-t py-4 text-xs text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} {settings.shopName}</span>
          <span>Built by Ibrahim Labs</span>
        </div>
      </footer>
    </div>
  );
}
