"use client";

import Breadcrumb from "@/components/product/Breadcrumb";

interface PolicyLayoutProps {
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}

export default function PolicyLayout({ title, lastUpdated, children }: PolicyLayoutProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: title }]} />
      <h1 className="text-4xl font-serif text-ivory mb-2">{title}</h1>
      <p className="text-sm text-ivory/40 mb-2">Last Updated: {lastUpdated}</p>
      <div className="gold-divider w-24 mb-8" />
      <div className="prose prose-invert max-w-none text-ivory/70 [&_h2]:text-gold [&_h2]:font-serif [&_h2]:text-xl [&_h2]:mt-8 [&_h2]:mb-3 [&_p]:leading-relaxed [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:text-ivory/60 [&_a]:text-gold [&_a:hover]:text-bright-gold [&_strong]:text-ivory">
        {children}
      </div>
    </div>
  );
}
