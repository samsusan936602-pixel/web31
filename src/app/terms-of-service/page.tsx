import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service for The Royal Board LLC.",
};

export default function TermsPage() {
  return (
    <PolicyLayout title="Terms of Service" lastUpdated="July 30, 2026">
      <p><strong>Effective Date:</strong> July 30, 2026</p>
      <p>Welcome to The Royal Board LLC. By accessing or using our website at theroyalboard.com, you agree to be bound by these Terms of Service. If you do not agree, please do not use our website.</p>

      <h2>1. Eligibility</h2>
      <p>You must be at least 18 years of age to make purchases when commerce is available. By using this website, you represent that you have the legal capacity to enter into binding contracts where applicable.</p>

      <h2>2. Account Registration</h2>
      <p>Current account screens are a browser-local preview only; they do not create a live customer account or track orders. Live account terms will be published before that service is enabled.</p>

      <h2>3. Product Information &amp; Pricing</h2>
      <p>We strive to display accurate product information, images, and pricing. However, we do not warrant that product descriptions, colors, or other content is accurate, complete, reliable, or error-free. Prices are subject to change without notice. We reserve the right to correct errors and modify or discontinue products at any time.</p>

      <h2>4. Orders &amp; Payment</h2>
      <p>This static preview does not accept orders or payment details, and it does not create an order confirmation. Do not submit card, bank, or wallet information. Terms governing live orders and payment methods will be published when a verified payment processor is connected.</p>

      <h2>5. Shipping</h2>
      <p>Our <a href="/shipping-policy">Shipping Policy</a> describes the intended fulfillment terms for future live orders. Delivery times will be estimates and not guaranteed once commerce is enabled.</p>

      <h2>6. Returns &amp; Refunds</h2>
      <p>We offer a 7-day return policy. See our <a href="/return-policy">Return Policy</a> for full details.</p>

      <h2>7. Intellectual Property</h2>
      <p>All content on this website, including text, graphics, logos, images, and software, is the property of The Royal Board LLC or its licensors and is protected by U.S. and international copyright and trademark laws. You may not reproduce, distribute, or create derivative works without our express written permission.</p>

      <h2>8. Prohibited Conduct</h2>
      <ul>
        <li>Using the site for any unlawful purpose.</li>
        <li>Attempting to gain unauthorized access to our systems.</li>
        <li>Interfering with other users&apos; use of the site.</li>
        <li>Using automated tools (bots, scrapers) without permission.</li>
        <li>Uploading malicious code or content.</li>
      </ul>

      <h2>9. Disclaimer of Warranties</h2>
      <p>This website and its content are provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind, either express or implied, including but not limited to implied warranties of merchantability, fitness for a particular purpose, or non-infringement.</p>

      <h2>10. Limitation of Liability</h2>
      <p>To the maximum extent permitted by law, The Royal Board LLC shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, or goodwill. Our total liability for any claim arising from your use of the site or products shall not exceed the amount you paid for the relevant order.</p>

      <h2>11. Dispute Resolution &amp; Arbitration</h2>
      <p>Any dispute arising from these Terms shall be resolved through binding arbitration administered by the American Arbitration Association (AAA) under its Commercial Arbitration Rules. Arbitration shall take place in Denver, Colorado. You waive your right to participate in a class action lawsuit or class-wide arbitration.</p>

      <h2>12. Governing Law</h2>
      <p>These Terms are governed by the laws of the State of Colorado, United States, without regard to conflict of law principles.</p>

      <h2>13. Force Majeure</h2>
      <p>We shall not be liable for delays or failures caused by acts of God, natural disasters, war, terrorism, pandemics, government actions, or other events beyond our reasonable control.</p>

      <h2>14. Changes to Terms</h2>
      <p>We may update these Terms at any time. Continued use of the site after changes constitutes acceptance of the updated Terms.</p>

      <h2>15. Contact</h2>
      <p>The Royal Board LLC<br />1234 Pearl Street, Denver, CO 80203, USA<br />Email: <a href="mailto:legal@theroyalboard.com">legal@theroyalboard.com</a></p>
    </PolicyLayout>
  );
}
