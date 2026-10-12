import Link from "next/link";

export default function RegisterPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-gold mb-4">ZORVAN TRADING</p>
      <h1 className="text-3xl font-serif text-ivory mb-3">Create an account</h1>
      <p className="text-ivory/60 text-sm leading-relaxed mb-8">Customer registration is coming soon. For product questions, contact <a href="mailto:support@zorvantrading.com" className="text-gold">support@zorvantrading.com</a>.</p>
      <Link href="/auth/login" className="block text-gold text-sm mb-6">Return to login</Link>
      <Link href="/" className="btn-gold inline-block rounded px-6 py-3 text-sm font-medium">Return to the collection</Link>
    </div>
  );
}
