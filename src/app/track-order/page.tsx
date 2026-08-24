import Breadcrumb from "@/components/product/Breadcrumb";
import { Package } from "@/components/ui/Icons";

export default function TrackOrderPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Track Your Order" }]} />
      <h1 className="text-4xl font-serif text-ivory mb-3">Track Your Order</h1>
      <div className="gold-divider w-24 mb-8" />
      <div className="bg-walnut/30 rounded-lg p-8 border border-gold/10 text-center">
        <Package className="text-gold mx-auto mb-4" size={32} />
        <h2 className="text-xl font-serif text-gold mb-3">Live tracking is not available</h2>
        <p className="text-ivory/60 text-sm leading-relaxed">This storefront is not yet creating live orders, so there is no tracking data to look up. Tracking will be enabled only after fulfillment services are connected.</p>
      </div>
    </div>
  );
}
