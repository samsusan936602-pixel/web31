import type { Metadata } from "next";
import PolicyLayout from "@/components/layout/PolicyLayout";

export const metadata: Metadata = {
  title: "Accessibility Statement",
  description: "Accessibility commitment and ADA compliance statement for The Royal Board.",
};

export default function AccessibilityPage() {
  return (
    <PolicyLayout title="Accessibility Statement" lastUpdated="July 30, 2026">
      <p><strong>Effective Date:</strong> July 30, 2026</p>
      <p>The Royal Board LLC is committed to making our website accessible to everyone, including individuals with disabilities. We strive to comply with the Americans with Disabilities Act (ADA) and the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA.</p>

      <h2>1. Our Commitment</h2>
      <p>We believe that all users should have equal access to our products and services. We are continuously working to improve the accessibility of our website and welcome feedback from our community.</p>

      <h2>2. Steps We Have Taken</h2>
      <ul>
        <li>Semantic HTML structure with proper heading hierarchy.</li>
        <li>Alt text for all product and content images.</li>
        <li>Keyboard navigation support throughout the site.</li>
        <li>Sufficient color contrast ratios (minimum 4.5:1 for text).</li>
        <li>Accessible forms with proper labels and error messages.</li>
        <li>Responsive design for all screen sizes and devices.</li>
        <li>ARIA labels for interactive elements.</li>
      </ul>

      <h2>3. Known Limitations</h2>
      <p>While we strive for full accessibility, future third-party content such as payment widgets or embedded media may introduce additional accessibility considerations. We will review those integrations before they are enabled.</p>

      <h2>4. Assistive Technology Compatibility</h2>
      <p>Our website is tested with major screen readers (NVDA, JAWS, VoiceOver) and keyboard-only navigation. We support browser zoom up to 200%.</p>

      <h2>5. Feedback</h2>
      <p>If you encounter any accessibility barriers or have suggestions for improvement, please contact us:</p>
      <ul>
        <li>Email: <a href="mailto:accessibility@theroyalboard.com">accessibility@theroyalboard.com</a></li>
        <li>Phone: (303) 555-0100</li>
        <li>Mail: The Royal Board LLC, Attn: ADA Coordinator, 1234 Pearl Street, Denver, CO 80203, USA</li>
      </ul>
      <p>We aim to respond to accessibility feedback within 3-5 business days.</p>

      <h2>6. Ongoing Efforts</h2>
      <p>We conduct regular accessibility audits and remediation. Our team reviews the site quarterly and after any major content or feature updates.</p>

      <h2>7. Third-Party Content</h2>
      <p>While we do not control third-party content, we encourage our partners to provide accessible experiences and select vendors who prioritize accessibility.</p>
    </PolicyLayout>
  );
}
