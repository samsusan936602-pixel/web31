import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-gold mb-4">ZORVAN TRADING</p>
      <h1 className="text-3xl font-serif text-ivory mb-3">Customer login</h1>
      <p className="text-ivory/60 text-sm leading-relaxed mb-8">Customer accounts will open when our account service is available. You can explore the full collection and keep items in your cart today.</p>
      <fieldset disabled className="text-left space-y-4 mb-8" aria-label="Login will be available when customer accounts open">
        <label className="block text-sm text-ivory/70">Email address<input type="email" autoComplete="username" className="block w-full mt-2 rounded border border-gold/20 bg-walnut/30 p-3 disabled:opacity-50" /></label>
        <label className="block text-sm text-ivory/70">Password<input type="password" autoComplete="current-password" className="block w-full mt-2 rounded border border-gold/20 bg-walnut/30 p-3 disabled:opacity-50" /></label>
        <button type="button" className="w-full rounded bg-gold/25 py-3 text-ivory/50 cursor-not-allowed">Login coming soon</button>
      </fieldset>
      <p className="text-sm text-ivory/60 mb-6">New here? <Link href="/auth/register" className="text-gold">Customer registration</Link></p>
      <Link href="/" className="btn-gold inline-block rounded px-6 py-3 text-sm font-medium">Return to the collection</Link>
    </div>
  );
}
