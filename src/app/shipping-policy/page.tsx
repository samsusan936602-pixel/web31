import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description: "Shipping information for ZORVAN TRADING — domestic and international shipping rates and delivery times.",
};

export default function ShippingPolicyPage() {
  return (
    <PolicyLayout title="Shipping Policy" lastUpdated="September 20, 2026">
      <p><strong>Effective Date:</strong> September 20, 2026</p>
      <p>We currently accept delivery addresses in the United States. A non-US billing address must be paired with a separate US shipping address.</p>

      <h2>1. Order Processing</h2>
      <ul>
        <li><strong>Standard orders:</strong> Processed within 1-3 business days.</li>
        <li><strong>Custom or personalized orders:</strong> 5-10 business days processing.</li>
        <li>Orders placed on weekends or holidays are processed the next business day.</li>
      </ul>

      <h2>2. Domestic Shipping (United States)</h2>
      <ul>
        <li><strong>Standard Shipping (5-7 business days):</strong> $5.00, free when the product subtotal is $70.00 or more.</li>
      </ul>

      <h2>3. International Shipping</h2>
      <p>International delivery is not available at checkout.</p>

      <h2>4. Restricted Shipping Regions</h2>
      <p>We do not ship to: Cuba, Iran, North Korea, Syria, Crimea Region, or other regions subject to U.S. trade embargoes.</p>

      <h2>5. Duties &amp; Taxes</h2>
      <p>Prices are in USD. The tax amount charged at checkout is $0. Shipping and the final total are displayed before payment.</p>

      <h2>6. Order Tracking</h2>
      <p>Once your order ships, you will receive an email with a tracking number. You can track your order at our <a href="/track-order">Track Your Order</a> page.</p>

      <h2>7. Shipping Address Accuracy</h2>
      <p>Please ensure your shipping address is correct. ZORVAN TRADING is not responsible for packages lost or delivered to an incorrect address provided by the customer. Additional shipping fees may apply for re-shipment.</p>

      <h2>8. Holiday Shipping</h2>
      <p>During peak holiday seasons (November-December), shipping may experience delays. We recommend placing orders early for holiday delivery. Cut-off dates for Christmas delivery will be posted on our website.</p>

      <h2>9. Lost or Stolen Packages</h2>
      <p>If your package is lost or stolen, contact us at <a href="mailto:support@zorvantrading.com">support@zorvantrading.com</a>. We will work with the carrier to locate the package. Claims must be filed within 30 days of the expected delivery date.</p>

      <h2>10. Contact</h2>
      <p>ZORVAN TRADING LLC<br />460 W 50 N STE 100, SALT LAKE CITY, UT 84101, USA<br />Email: <a href="mailto:support@zorvantrading.com">support@zorvantrading.com</a></p>
    </PolicyLayout>
  );
}
