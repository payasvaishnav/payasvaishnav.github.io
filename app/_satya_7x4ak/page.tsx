import type { Metadata } from "next";
import ControlPlane from "@/components/control-plane/control-plane";

export const metadata: Metadata = {
  title: "Control Plane",
  robots: { index: false, follow: false },
};

// The browser refuses to send anything from this page anywhere but the site and GitHub's API.
// Not applied in development, where Next.js needs more than this allows.
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://api.github.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default function ControlPlanePage() {
  return (
    <>
      {process.env.NODE_ENV === "production" && <meta httpEquiv="Content-Security-Policy" content={POLICY} />}
      <ControlPlane />
    </>
  );
}
