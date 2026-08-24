import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Cookie & Local Storage Notice",
  description: "Cookie and browser-storage information for the current The Royal Board static storefront preview.",
};

export default function CookiePolicyPage() {
  return (
    <PolicyLayout title="Cookie & Local Storage Notice" lastUpdated="July 31, 2026">
      <p><strong>Effective Date:</strong> July 31, 2026</p>
      <p>This page describes the current static preview, not a future commerce implementation.</p>

      <h2>1. Application Cookies</h2>
      <p>The application does not currently create Google Analytics, Google Ads, advertising, payment-processor, or other application cookies. It does not run a cookie-consent or preference system because those tracking services are not active.</p>

      <h2>2. Local Storage</h2>
      <p>For preview convenience, the site may store these values in your browser&apos;s local storage:</p>
      <ul>
        <li><strong>royal-board-cart:</strong> the products and quantities in your local cart.</li>
        <li><strong>royal-board-auth:</strong> a mock profile used only to demonstrate account screens.</li>
      </ul>
      <p>These values stay in your browser and can be removed through your browser&apos;s site-data controls. Clearing site data removes them.</p>

      <h2>3. Future Changes</h2>
      <p>If analytics, advertising, payment, or consent tooling is introduced, this notice will be replaced with the exact provider names, storage keys, purposes, durations, and available choices before those services are enabled.</p>

      <h2>4. Contact</h2>
      <p>The Royal Board LLC<br />1234 Pearl Street, Denver, CO 80203, USA<br />Email: <a href="mailto:privacy@theroyalboard.com">privacy@theroyalboard.com</a></p>
    </PolicyLayout>
  );
}
