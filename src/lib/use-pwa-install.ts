import { useState, useEffect, useCallback } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface PwaInstallState {
  isInstalled: boolean;
  canInstall: boolean;
  platform: "ios" | "android" | "desktop";
  promptInstall: () => Promise<boolean>;
  dismissInstall: () => void;
  isDismissed: boolean;
}

function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false;

  // 1. Standard W3C display-mode media query
  const isDisplayStandalone = window.matchMedia("(display-mode: standalone)").matches;

  // 2. iOS Safari standalone property
  const isIosStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  // 3. Android TWA / PWA referrer
  const isTwa = typeof document !== "undefined" && document.referrer.includes("android-app://");

  return isDisplayStandalone || isIosStandalone || isTwa;
}

function detectPlatform(): "ios" | "android" | "desktop" {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (/android/.test(ua)) return "android";
  return "desktop";
}

export function usePwaInstall(): PwaInstallState {
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<"ios" | "android" | "desktop">(() => detectPlatform());
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return (
      sessionStorage.getItem("opticare_install_dismissed") === "true" ||
      localStorage.getItem("opticare_install_dismissed") === "true"
    );
  });

  const checkState = useCallback(() => {
    const standalone = checkIsStandalone();
    setIsInstalled(standalone);
    setPlatform(detectPlatform());
    if (typeof window !== "undefined") {
      setIsDismissed(
        sessionStorage.getItem("opticare_install_dismissed") === "true" ||
          localStorage.getItem("opticare_install_dismissed") === "true",
      );
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Initial check
    checkState();

    // 1. Listen for display-mode change (e.g. installed or launched)
    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleMediaChange);
    } else {
      // Fallback for older browsers
      mediaQuery.addListener(handleMediaChange);
    }

    // 2. Listen for appinstalled event
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("appinstalled", handleAppInstalled);

    // 3. Listen for Chromium beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // 4. Re-check on visibilitychange and focus
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkState();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", checkState);

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener("change", handleMediaChange);
      } else {
        mediaQuery.removeListener(handleMediaChange);
      }
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", checkState);
    };
  }, [checkState]);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
        setDeferredPrompt(null);
        return true;
      }
    } catch (err) {
      console.warn("PWA prompt error:", err);
    }
    return false;
  }, [deferredPrompt]);

  const dismissInstall = useCallback(() => {
    setIsDismissed(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("opticare_install_dismissed", "true");
      localStorage.setItem("opticare_install_dismissed", "true");
    }
  }, []);

  return {
    isInstalled,
    canInstall: !isInstalled && deferredPrompt !== null,
    platform,
    promptInstall,
    dismissInstall,
    isDismissed,
  };
}
