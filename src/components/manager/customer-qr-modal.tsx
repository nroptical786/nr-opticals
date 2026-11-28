import { apiFetch } from "@/lib/api-fetch";
import { PUBLISHED_APP_URL, isPrivateAppOrigin } from "@/lib/app-url";
import { useState, useEffect } from "react";
import QRCode from "qrcode";
import {
  QrCode,
  Download,
  Printer,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Customer } from "@/lib/types";
import { useStore } from "@/lib/store";

interface CustomerQrModalProps {
  customer: Customer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getClientCanonicalUrl(): string {
  const envUrl = (import.meta.env as Record<string, string | undefined>)["VITE_APP_URL"];
  if (envUrl && envUrl.trim()) {
    let clean = envUrl.trim();
    if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
      clean = `https://${clean}`;
    }
    return clean.replace(/\/+$/, "");
  }

  if (typeof window !== "undefined" && !isPrivateAppOrigin(window.location.origin)) {
    return window.location.origin.replace(/\/+$/, "");
  }

  return PUBLISHED_APP_URL;
}

// Client-side in-memory cache for generated QR codes & canonical activation URLs
const qrCache = new Map<string, { qrUrl: string; activationUrl: string }>();

export function CustomerQrModal({ customer, open, onOpenChange }: CustomerQrModalProps) {
  const s = useStore();
  const [qrUrl, setQrUrl] = useState<string>("");
  const [activationUrl, setActivationUrl] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!open || !customer) return;

    const targetCustomer = customer;
    let isMounted = true;

    // Fast-path: Check memory cache first to render immediately
    if (qrCache.has(targetCustomer.id)) {
      const cached = qrCache.get(targetCustomer.id)!;
      setQrUrl(cached.qrUrl);
      setActivationUrl(cached.activationUrl);
      setLoading(false);
      return;
    }

    setLoading(true);

    async function loadQr() {
      try {
        const token =
          s.sessionToken ||
          (typeof sessionStorage !== "undefined"
            ? sessionStorage.getItem("opticare_session_token")
            : null);
        const headers: Record<string, string> = {
          "content-type": "application/json",
        };
        if (token) {
          headers["authorization"] = `Bearer ${token}`;
        }

        const res = await apiFetch("/api/customer/generate-activation-qr", {
          method: "POST",
          credentials: "include",
          headers,
          body: JSON.stringify({ customerId: targetCustomer.id }),
        });

        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.success && data.qrDataUrl) {
            qrCache.set(targetCustomer.id, {
              qrUrl: data.qrDataUrl,
              activationUrl: data.activationUrl,
            });
            setQrUrl(data.qrDataUrl);
            setActivationUrl(data.activationUrl);
            setLoading(false);
            return;
          }
        }
      } catch (e) {
        console.warn("Server QR endpoint failed, falling back to local generation:", e);
      }

      // Fallback local QR generation with canonical production URL
      try {
        const origin = getClientCanonicalUrl();
        const fallbackUrl = `${origin}/activate?token=${targetCustomer.id}`;
        const localQr = await QRCode.toDataURL(fallbackUrl, {
          width: 320,
          margin: 2,
          color: { dark: "#0f172a", light: "#ffffff" },
        });
        if (isMounted) {
          qrCache.set(targetCustomer.id, {
            qrUrl: localQr,
            activationUrl: fallbackUrl,
          });
          setQrUrl(localQr);
          setActivationUrl(fallbackUrl);
        }
      } catch (err) {
        console.error("Local QR generation failed:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadQr();

    return () => {
      isMounted = false;
    };
  }, [open, customer, s.role, s.currentAccountId, s.sessionToken]);

  if (!customer) return null;

  const downloadQr = () => {
    if (!qrUrl) return;
    const a = document.createElement("a");
    a.href = qrUrl;
    a.download = `NR-Opticals-Activation-${customer.name.replace(/\s+/g, "_")}-${customer.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success("Activation QR code downloaded");
  };

  const printQrCard = () => {
    if (!qrUrl) return;
    const printWindow = window.open("", "_blank", "width=600,height=700");
    if (!printWindow) {
      toast.error("Please allow pop-ups to print the customer pass");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>NR OPTICALS Access Pass — ${customer.name}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              padding: 32px;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 90vh;
              background-color: #f8fafc;
              color: #0f172a;
              margin: 0;
            }
            .card {
              background: #ffffff;
              border: 2px solid #0284c7;
              border-radius: 20px;
              padding: 28px;
              width: 340px;
              text-align: center;
              box-shadow: 0 4px 12px rgba(0,0,0,0.06);
            }
            .brand {
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 8px;
              color: #0284c7;
              font-size: 20px;
              font-weight: 800;
              margin-bottom: 4px;
            }
            .subtitle {
              font-size: 11px;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin-bottom: 20px;
            }
            .qr-wrap {
              background: #ffffff;
              padding: 12px;
              border-radius: 12px;
              display: inline-block;
              border: 1px solid #e2e8f0;
              margin-bottom: 16px;
            }
            .qr-wrap img {
              width: 220px;
              height: 220px;
              display: block;
            }
            .name {
              font-size: 18px;
              font-weight: 700;
              color: #0f172a;
              margin: 0 0 4px;
            }
            .meta {
              font-size: 12px;
              color: #475569;
              margin-bottom: 16px;
            }
            .instructions {
              text-align: left;
              background: #f0fdf4;
              border: 1px solid #bbf7d0;
              border-radius: 10px;
              padding: 10px 14px;
              font-size: 11px;
              color: #166534;
              line-height: 1.4;
            }
            .instructions ol {
              margin: 4px 0 0;
              padding-left: 18px;
            }
            .footer {
              margin-top: 16px;
              font-size: 10px;
              color: #94a3b8;
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="brand">NR OPTICALS</div>
            <div class="subtitle">Digital Optical Pass & Membership</div>
            <div class="qr-wrap">
              <img src="${qrUrl}" alt="Activation QR" />
            </div>
            <div class="name">${customer.name}</div>
            <div class="meta">ID: <strong>${customer.id}</strong> · Mobile: ${customer.phone}</div>
            <div class="instructions">
              <strong>How to activate:</strong>
              <ol>
                <li>Open Google Lens or your phone camera</li>
                <li>Scan this QR code</li>
                <li>Set your 6-digit PIN & claim Care Plus benefits</li>
              </ol>
            </div>
            <div class="footer">NR OPTICALS · Powered by Ibrahim Labs</div>
          </div>
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const copyLink = () => {
    if (!activationUrl) return;
    navigator.clipboard.writeText(activationUrl);
    setCopied(true);
    toast.success("Activation link copied to clipboard");
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card text-foreground">
        <DialogHeader>
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400 mb-2">
            <QrCode className="size-6" />
          </div>
          <DialogTitle className="text-center text-lg font-bold">
            Customer Onboarding QR Code
          </DialogTitle>
          <DialogDescription className="text-center text-xs">
            Show this QR code to <strong className="text-foreground">{customer.name}</strong> to
            scan using Google Lens or their smartphone camera.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center space-y-4 py-2">
          {/* Customer Meta Badge */}
          <div className="w-full rounded-xl bg-secondary/60 p-3 text-center text-xs space-y-0.5">
            <div className="font-semibold text-foreground text-sm">{customer.name}</div>
            <div className="text-muted-foreground">
              Customer ID:{" "}
              <span className="font-mono font-medium text-foreground">{customer.id}</span>
              {" · "}
              Mobile: <span className="font-medium text-foreground">{customer.phone}</span>
            </div>
          </div>

          {/* QR Code Container */}
          <div className="relative flex size-64 items-center justify-center rounded-2xl border-2 border-primary/20 bg-white p-3 shadow-sm overflow-hidden">
            {loading ? (
              <div className="relative flex size-full flex-col items-center justify-center">
                <Skeleton className="size-full rounded-xl bg-muted/40" />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-7 animate-spin text-primary" />
                  <span className="font-semibold text-foreground">Generating secure QR…</span>
                </div>
              </div>
            ) : qrUrl ? (
              <img
                src={qrUrl}
                alt={`Activation QR for ${customer.name}`}
                className="size-full object-contain"
              />
            ) : (
              <div className="text-xs text-destructive">Failed to generate QR code</div>
            )}
          </div>

          {/* Feature Highlights */}
          <div className="w-full rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-xs text-muted-foreground space-y-1">
            <div className="font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
              <Sparkles className="size-3.5" /> What happens when scanned:
            </div>
            <p className="text-[11px] leading-relaxed">
              Google Lens immediately opens the customer portal onboarding. The customer accepts
              terms, sets their confidential 6-digit PIN, and activates their ₹20/mo Care Plus
              membership.
            </p>
          </div>

          {/* Actions */}
          <div className="flex w-full flex-col gap-2 pt-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="flex-1 text-xs"
              onClick={printQrCard}
              disabled={loading || !qrUrl}
            >
              <Printer className="mr-1.5 size-3.5" /> Print QR Card
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1 text-xs"
              onClick={downloadQr}
              disabled={loading || !qrUrl}
            >
              <Download className="mr-1.5 size-3.5" /> Download PNG
            </Button>
          </div>

          {activationUrl && (
            <button
              type="button"
              onClick={copyLink}
              className="text-[11px] text-muted-foreground hover:text-primary transition-colors underline"
            >
              {copied ? "✓ Activation link copied" : "Copy activation URL directly"}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
