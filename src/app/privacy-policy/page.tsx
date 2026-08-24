import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "Privacy information for the current The Royal Board static storefront preview.",
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyLayout title="Privacy Notice" lastUpdated="July 31, 2026">
      <p><strong>Effective Date:</strong> July 31, 2026</p>
      <p>The Royal Board LLC currently operates this website as a static storefront preview. The site is not accepting live orders, payment details, account registrations, newsletter subscriptions, or contact-form submissions.</p>

      <h2>1. What This Preview Stores</h2>
      <p>The preview can save a shopping cart and a mock account profile in your own browser&apos;s local storage. This information remains on your device unless you clear your browser data. It is not transmitted by this static site to a The Royal Board order, account, or email system.</p>

      <h2>2. Information You Should Not Submit</h2>
      <p>Do not enter credit-card, bank, or other sensitive payment information into this preview. Checkout is disabled and no payment processor is connected. Please use the contact email addresses shown on the site for general enquiries rather than relying on an on-page form.</p>

      <h2>3. Cookies, Analytics, and Advertising</h2>
      <p>The application currently does not set application cookies or run Google Analytics, Google Ads, marketing pixels, Stripe, PayPal, Apple Pay, or Google Pay integrations. It does not intentionally use personal information for targeted advertising or sell personal information.</p>

      <h2>4. Hosting and Links</h2>
      <p>Our hosting provider may process limited technical request data, such as IP address and browser information, to deliver and secure the website. External links are governed by the privacy notices of their respective providers.</p>

      <h2>5. Future Commerce Launch</h2>
      <p>Before live payments, orders, analytics, marketing, or customer accounts are enabled, this notice and the Cookie Policy will be updated to identify the actual services, data uses, retention periods, and available privacy choices. Those production policies should be reviewed by qualified legal counsel before launch.</p>

      <h2>6. Contact</h2>
      <p>The Royal Board LLC<br />1234 Pearl Street, Denver, CO 80203, USA<br />Email: <a href="mailto:privacy@theroyalboard.com">privacy@theroyalboard.com</a></p>
    </PolicyLayout>
  );
}
