import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Warranty Policy",
  description: "Warranty information for The Royal Board products.",
};

export default function WarrantyPage() {
  return (
    <PolicyLayout title="Warranty Policy" lastUpdated="July 30, 2026">
      <p><strong>Effective Date:</strong> July 30, 2026</p>
      <p><strong>Current status:</strong> This warranty is intended for future live purchases. The static storefront preview is not currently accepting orders.</p>
      <p>The Royal Board LLC stands behind the quality of our products. This Limited Warranty covers manufacturing defects in materials and workmanship.</p>

      <h2>1. Warranty Period</h2>
      <ul>
        <li><strong>Chess Sets &amp; Boards:</strong> 1 year from date of purchase.</li>
        <li><strong>Accessories (Clocks, Storage):</strong> 6 months from date of purchase.</li>
        <li><strong>Care Products &amp; Consumables:</strong> 30 days from date of purchase.</li>
      </ul>

      <h2>2. What Is Covered</h2>
      <ul>
        <li>Manufacturing defects in materials.</li>
        <li>Defects in workmanship.</li>
        <li>Structural failures under normal use.</li>
        <li>Cracking or warping due to manufacturing (not environmental conditions).</li>
      </ul>

      <h2>3. What Is Not Covered</h2>
      <ul>
        <li>Damage from misuse, abuse, or neglect.</li>
        <li>Damage from improper care or maintenance.</li>
        <li>Modifications or alterations to the product.</li>
        <li>Normal wear and tear.</li>
        <li>Damage from environmental conditions (humidity, temperature, sunlight).</li>
        <li>Cosmetic variations natural to wood and stone products.</li>
        <li>Products purchased from unauthorized sellers.</li>
      </ul>

      <h2>4. Warranty Claim Process</h2>
      <ol className="list-decimal pl-6 space-y-2 text-ivory/60 mb-4">
        <li>Email <a href="mailto:warranty@theroyalboard.com">warranty@theroyalboard.com</a> with your order number and a description of the defect.</li>
        <li>Attach clear photos of the defect and proof of purchase.</li>
        <li>We will review your claim within 3-5 business days.</li>
        <li>If approved, we will repair, replace, or refund the product at our discretion.</li>
        <li>Return the defective item if requested (we cover shipping for approved claims).</li>
      </ol>

      <h2>5. Remedies</h2>
      <p>At our discretion, we will: (a) repair the product, (b) replace the product with an equivalent item, or (c) issue a full refund of the purchase price.</p>

      <h2>6. Limitations</h2>
      <p>This warranty is non-transferable and applies only to the original purchaser. This warranty is in lieu of all other warranties, express or implied, including merchantability and fitness for a particular purpose. Our total liability shall not exceed the original purchase price of the product.</p>

      <h2>7. Contact</h2>
      <p>The Royal Board LLC<br />1234 Pearl Street, Denver, CO 80203, USA<br />Email: <a href="mailto:warranty@theroyalboard.com">warranty@theroyalboard.com</a></p>
    </PolicyLayout>
  );
}
