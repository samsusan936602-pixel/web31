import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description: "Shipping information for The Royal Board — domestic and international shipping rates and delivery times.",
};

export default function ShippingPolicyPage() {
  return (
    <PolicyLayout title="Shipping Policy" lastUpdated="July 30, 2026">
      <p><strong>Effective Date:</strong> July 30, 2026</p>
      <p><strong>Current status:</strong> This policy is intended for future live orders. The static storefront preview is not currently accepting orders or payments.</p>

      <h2>1. Order Processing</h2>
      <ul>
        <li><strong>Standard orders:</strong> Processed within 1-3 business days.</li>
        <li><strong>Custom or personalized orders:</strong> 5-10 business days processing.</li>
        <li>Orders placed on weekends or holidays are processed the next business day.</li>
      </ul>

      <h2>2. Domestic Shipping (United States)</h2>
      <ul>
        <li><strong>Standard Shipping (5-7 business days):</strong> Free on orders over $150. Otherwise $9.95.</li>
        <li><strong>Express Shipping (2-3 business days):</strong> $25.00</li>
        <li><strong>Overnight Shipping (1 business day):</strong> $45.00 (orders must be placed before 12 PM MT)</li>
      </ul>

      <h2>3. International Shipping</h2>
      <ul>
        <li><strong>Canada &amp; Mexico:</strong> $35-$50 (7-14 business days)</li>
        <li><strong>Europe &amp; Australia:</strong> $50-$80 (10-21 business days)</li>
        <li><strong>Other Regions:</strong> $60-$120 (14-30 business days)</li>
      </ul>

      <h2>4. Restricted Shipping Regions</h2>
      <p>We do not ship to: Cuba, Iran, North Korea, Syria, Crimea Region, or other regions subject to U.S. trade embargoes.</p>

      <h2>5. Duties &amp; Taxes</h2>
      <p>International orders may be subject to customs duties, import taxes, and fees imposed by the destination country. These charges are the responsibility of the recipient and are not included in the product price or shipping cost. Colorado state sales tax is applied to orders shipped within Colorado.</p>

      <h2>6. Order Tracking</h2>
      <p>Once your order ships, you will receive an email with a tracking number. You can track your order at our <a href="/track-order">Track Your Order</a> page.</p>

      <h2>7. Shipping Address Accuracy</h2>
      <p>Please ensure your shipping address is correct. The Royal Board is not responsible for packages lost or delivered to an incorrect address provided by the customer. Additional shipping fees may apply for re-shipment.</p>

      <h2>8. Holiday Shipping</h2>
      <p>During peak holiday seasons (November-December), shipping may experience delays. We recommend placing orders early for holiday delivery. Cut-off dates for Christmas delivery will be posted on our website.</p>

      <h2>9. Lost or Stolen Packages</h2>
      <p>If your package is lost or stolen, contact us at <a href="mailto:shipping@theroyalboard.com">shipping@theroyalboard.com</a>. We will work with the carrier to locate the package. Claims must be filed within 30 days of the expected delivery date.</p>

      <h2>10. Contact</h2>
      <p>The Royal Board LLC<br />1234 Pearl Street, Denver, CO 80203, USA<br />Email: <a href="mailto:shipping@theroyalboard.com">shipping@theroyalboard.com</a></p>
    </PolicyLayout>
  );
}
