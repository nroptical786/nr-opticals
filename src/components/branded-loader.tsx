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
        <div className="relative z-10 flex items-center justify-center">
          <img
            src={LOGO_FULL_URL}
            alt={BRAND_NAME}
            className="h-20 w-auto max-w-[200px] object-contain sm:h-24"
            width={96}
            height={96}
          />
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
