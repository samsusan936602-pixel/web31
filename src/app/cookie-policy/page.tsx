import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Cookie & Local Storage Notice",
  description: "Cookie and browser-storage information for the ZORVAN TRADING storefront.",
};

export default function CookiePolicyPage() {
  return (
    <PolicyLayout title="Cookie & Local Storage Notice" lastUpdated="September 20, 2026">
      <p><strong>Effective Date:</strong> September 20, 2026</p>
      <p>This page describes storage used by the current ZORVAN TRADING website.</p>

      <h2>1. Application Cookies</h2>
      <p>The essential zorvan-checkout cookie links your browser to checkout and payment status for up to one day. It is Secure, HttpOnly and SameSite=Strict in production. Advertising and analytics tracking are not enabled.</p>

      <h2>2. Local Storage</h2>
      <p>The site stores the following value in your browser&apos;s local storage:</p>
      <ul>
        <li><strong>zorvan-cart-v1:</strong> the products and quantities in your local cart.</li>
      </ul>
      <p>These values stay in your browser and can be removed through your browser&apos;s site-data controls. Clearing site data removes them.</p>
      <p>The session-storage key zorvan-payment-order retains only an order identifier to recover payment status after a refresh. Card details are never stored in browser storage. Checkout contact and shipping information is saved on our server when you continue to payment. Cloudflare may use security cookies when needed to protect website delivery.</p>

      <h2>3. Future Changes</h2>
      <p>If analytics, advertising, payment, or consent tooling is introduced, this notice will be replaced with the exact provider names, storage keys, purposes, durations, and available choices before those services are enabled.</p>

      <h2>4. Contact</h2>
      <p>ZORVAN TRADING LLC<br />460 W 50 N STE 100, SALT LAKE CITY, UT 84101, USA<br />Email: <a href="mailto:support@zorvantrading.com">support@zorvantrading.com</a></p>
    </PolicyLayout>
  );
}
