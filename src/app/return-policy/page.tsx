import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Return & Refund Policy — 7-Day Returns",
  description: "ZORVAN TRADING offers a 7-day return policy. See conditions, process, and exclusions.",
};

export default function ReturnPolicyPage() {
  return (
    <PolicyLayout title="Return & Refund Policy" lastUpdated="September 20, 2026">
      <p><strong>Effective Date:</strong> September 20, 2026</p>
      <p>This policy applies to purchases from ZORVAN TRADING LLC. Contact support with your order reference before returning an item.</p>
      <p>We want you to love your purchase. If you&apos;re not completely satisfied, we offer a <strong>7-day return policy</strong> from the date of delivery.</p>

      <h2>1. Return Window</h2>
      <p>You may request a return within <strong>7 calendar days</strong> of receiving your order. Returns requested after 7 days will not be accepted.</p>

      <h2>2. Return Conditions</h2>
      <p>To be eligible for a return, your item must be:</p>
      <ul>
        <li>Unused and in its original condition.</li>
        <li>In the original packaging with all accessories and documentation.</li>
        <li>Accompanied by the original purchase receipt or order number.</li>
      </ul>

      <h2>3. Non-Returnable Items</h2>
      <ul>
        <li>Custom or personalized products.</li>
        <li>Gift cards.</li>
        <li>Opened board care products (for hygiene reasons).</li>
        <li>Items marked as final sale or clearance.</li>
      </ul>

      <h2>4. Return Process</h2>
      <ol className="list-decimal pl-6 space-y-2 text-ivory/60 mb-4">
        <li>Email <a href="mailto:support@zorvantrading.com">support@zorvantrading.com</a> within 7 days of delivery with your order number and reason for return.</li>
        <li>We will review your request and issue a Return Merchandise Authorization (RMA) number within 1-2 business days.</li>
        <li>Pack the item securely with the RMA number clearly marked on the package.</li>
        <li>Contact support@zorvantrading.com for return authorization and the appropriate return shipping address before sending a package.</li>
        <li>We will process your refund within 3-5 business days of receiving the returned item.</li>
      </ol>

      <h2>5. Shipping Costs for Returns</h2>
      <ul>
        <li><strong>Non-defective items:</strong> The buyer is responsible for return shipping costs.</li>
        <li><strong>Defective or incorrect items:</strong> We will cover return shipping costs and send a replacement or full refund.</li>
        <li>Original shipping charges are non-refundable.</li>
      </ul>

      <h2>6. Refund Method</h2>
      <p>Refunds are issued to the original payment method. Processing times vary by bank or card issuer (typically 5-10 business days).</p>

      <h2>7. Exchanges</h2>
      <p>You may exchange an item within 7 days of delivery for a product of equal or lesser value. Price differences will be refunded; you are responsible for any price increase and return shipping.</p>

      <h2>8. Damaged or Defective Items</h2>
      <p>If your item arrives damaged or defective, please notify us within <strong>48 hours</strong> of delivery with photos of the damage. We will arrange a free replacement or full refund.</p>

      <h2>9. Order Cancellation</h2>
      <p>Orders can be cancelled before shipping. Once shipped, the order is subject to the return policy. Contact us immediately at <a href="mailto:support@zorvantrading.com">support@zorvantrading.com</a> to cancel.</p>

      <h2>10. Contact</h2>
      <p>ZORVAN TRADING LLC<br />460 W 50 N STE 100, SALT LAKE CITY, UT 84101, USA<br />Email: <a href="mailto:support@zorvantrading.com">support@zorvantrading.com</a></p>
    </PolicyLayout>
  );
}
