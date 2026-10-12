import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description: "Privacy information for the ZORVAN TRADING storefront.",
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyLayout title="Privacy Notice" lastUpdated="October 8, 2026">
      <p><strong>Effective Date:</strong> October 8, 2026</p>
      <p>ZORVAN TRADING LLC operates this website to sell products and provide customer support. Customer account registration and newsletter subscriptions are not enabled.</p>

      <h2>1. Shopping Cart and Checkout</h2>
      <p>Your cart is stored in your browser. At checkout, we receive your email, billing and shipping addresses, selected products and quantities to process and fulfill your order. Order references, amounts and payment status are retained for fulfillment, support and financial recordkeeping. An essential session cookie restricts access to your checkout status. Abandoned checkout addresses without a payment submission are removed after one day.</p>

      <h2>2. Payment and Support Information</h2>
      <p>Card details are sent directly from your browser to our payment service. Our servers receive a single-use token and transaction status, not the full card number or security code. Billing, shipping and order information is shared with the payment service to process the transaction. For enquiries, email support@zorvantrading.com. Our support email services use Cloudflare Email Routing, Gmail and Brevo.</p>

      <h2>3. Cookies, Analytics, and Advertising</h2>
      <p>We use essential checkout storage, but do not run advertising pixels or analytics trackers. We do not sell personal information or use it for targeted advertising.</p>

      <h2>4. Hosting and Links</h2>
      <p>Alibaba Cloud hosts our website and Cloudflare provides DNS, HTTPS delivery and security services. These providers may process technical request data, such as IP address and browser information, to deliver and secure the website. External links are governed by the privacy notices of their respective providers.</p>

      <h2>5. Your Choices</h2>
      <p>You can clear browser storage to remove your local cart and session. Contact support@zorvantrading.com with access, correction or deletion requests. Financial and order records may need to be retained for applicable recordkeeping obligations, dispute resolution and fraud prevention.</p>

      <h2>6. Contact</h2>
      <p>ZORVAN TRADING LLC<br />460 W 50 N STE 100, SALT LAKE CITY, UT 84101, USA<br />Email: <a href="mailto:support@zorvantrading.com">support@zorvantrading.com</a></p>
    </PolicyLayout>
  );
}
