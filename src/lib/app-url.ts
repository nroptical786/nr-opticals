/**
 * Stable public address of the published app. Customer QR codes must open on a site anyone can
 * reach, so links generated from the editor preview (which needs a Lovable login) or localhost
 * fall back to this address. Override with VITE_APP_URL once a custom domain is connected.
 */
export const PUBLISHED_APP_URL = "https://project--0a4085a3-e748-45b7-bff6-825f9210a798.lovable.app";

/** True for addresses a customer's phone cannot open: localhost and the private editor preview. */
export function isPrivateAppOrigin(origin: string): boolean {
  return (
    /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/.test(origin) ||
    origin.includes("id-preview--") ||
    origin.includes("lovableproject.com") ||
    /-dev\.lovable\.app/.test(origin)
  );
}
