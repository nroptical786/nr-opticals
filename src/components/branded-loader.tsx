import { LOGO_FULL_URL, BRAND_NAME } from "@/lib/brand";

interface BrandedLoadingScreenProps {
  status?: string;
  className?: string;
  fullScreen?: boolean;
}

export function BrandedLoadingScreen({
  status = "Preparing your experience…",
  className = "",
  fullScreen = true,
}: BrandedLoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        fullScreen ? "fixed inset-0 z-50 min-h-screen" : "w-full py-12"
      } flex flex-col items-center justify-center bg-brand-background text-foreground select-none px-6 transition-opacity duration-300 ${className}`}
    >
      <div className="relative flex flex-col items-center">
        {/* Optical Ambient Halo / Glow */}
        <div
          className="absolute -inset-8 rounded-full bg-gradient-to-tr from-brand-blue/20 via-sky-400/15 to-transparent blur-2xl pointer-events-none animate-pulse motion-reduce:animate-none"
          aria-hidden="true"
        />

        {/* Center Official Brand Logo with Smooth Scale-In & Optical Sweep */}
        <div className="relative z-10 flex items-center justify-center p-4 rounded-3xl bg-card/85 backdrop-blur-sm border border-border/70 shadow-lg shadow-brand-blue/5 animate-[logo-scale-in_0.5s_cubic-bezier(0.16,1,0.3,1)_forwards] motion-reduce:animate-none">
          <img
            src={LOGO_FULL_URL}
            alt={BRAND_NAME}
            className="h-20 w-auto max-w-[200px] object-contain sm:h-24"
            width={180}
            height={96}
          />
          {/* Subtle Optical Light Sweep */}
          <div
            className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none"
            aria-hidden="true"
          >
            <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-12 animate-[optical-sweep_2.5s_infinite_ease-in-out] motion-reduce:hidden" />
          </div>
        </div>

        {/* Progress Feedback */}
        <div className="relative z-10 mt-6 flex flex-col items-center space-y-2.5">
          {/* Micro Progress Bar */}
          <div
            className="relative h-1 w-36 overflow-hidden rounded-full bg-muted/80"
            aria-hidden="true"
          >
            <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-brand-blue animate-[optical-sweep_1.6s_infinite_ease-in-out] motion-reduce:w-full" />
          </div>

          {/* Status Message */}
          <p className="text-xs font-medium text-muted-foreground tracking-wide">
            {status}
          </p>
        </div>
      </div>
    </div>
  );
}
