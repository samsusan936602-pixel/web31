import Breadcrumb from "@/components/product/Breadcrumb";
import { Mail, Phone, MapPin, Clock } from "@/components/ui/Icons";

export default function ContactPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Contact Us" }]} />
      <h1 className="text-4xl font-serif text-ivory mb-3">Contact Us</h1>
      <div className="gold-divider w-24 mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-serif text-gold mb-6">Get In Touch</h2>
          <div className="space-y-4">
            <div className="flex items-start gap-3"><MapPin className="text-gold mt-1" size={20} /><div><p className="text-ivory text-sm font-medium">Address</p><p className="text-ivory/50 text-sm">The Royal Board LLC<br />1234 Pearl Street<br />Denver, CO 80203, USA</p></div></div>
            <div className="flex items-start gap-3"><Mail className="text-gold mt-1" size={20} /><div><p className="text-ivory text-sm font-medium">Email</p><p className="text-ivory/50 text-sm"><a href="mailto:hello@theroyalboard.com" className="hover:text-gold">hello@theroyalboard.com</a><br /><a href="mailto:support@theroyalboard.com" className="hover:text-gold">support@theroyalboard.com</a></p></div></div>
            <div className="flex items-start gap-3"><Phone className="text-gold mt-1" size={20} /><div><p className="text-ivory text-sm font-medium">Phone</p><p className="text-ivory/50 text-sm">(303) 555-0100</p></div></div>
            <div className="flex items-start gap-3"><Clock className="text-gold mt-1" size={20} /><div><p className="text-ivory text-sm font-medium">Business Hours</p><p className="text-ivory/50 text-sm">Monday - Friday: 9 AM - 5 PM MT<br />Saturday: 10 AM - 2 PM MT<br />Sunday: Closed</p></div></div>
          </div>
        </div>
        <div className="bg-walnut/30 rounded-lg p-8 border border-gold/10">
          <h2 className="text-xl font-serif text-gold mb-3">Email us directly</h2>
          <p className="text-ivory/60 text-sm leading-relaxed mb-6">The contact form is disabled until a verified message-delivery service is connected. Please use email for enquiries so your message is not lost.</p>
          <a href="mailto:hello@theroyalboard.com" className="btn-gold inline-block rounded px-6 py-3 text-sm font-medium tracking-wide">Email The Royal Board</a>
        </div>
      </div>
    </div>
  );
}
