import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-gold mb-4">Preview mode</p>
      <h1 className="text-3xl font-serif text-ivory mb-3">Customer accounts are not live</h1>
      <p className="text-ivory/60 text-sm leading-relaxed mb-8">This static preview does not authenticate customers or safely receive account credentials. Please do not enter an email address or password here.</p>
      <Link href="/" className="btn-gold inline-block rounded px-6 py-3 text-sm font-medium">Return to the collection</Link>
    </div>
  );
}
