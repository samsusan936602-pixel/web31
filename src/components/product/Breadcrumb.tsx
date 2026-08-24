"use client";

import Link from "next/link";
import { ChevronRight } from "@/components/ui/Icons";

interface Crumb {
  label: string;
  href?: string;
}

export default function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav className="flex items-center gap-2 text-sm text-ivory/50 mb-6">
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-2">
          {item.href ? (
            <Link href={item.href} className="hover:text-gold transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-ivory/70">{item.label}</span>
          )}
          {i < items.length - 1 && <ChevronRight size={14} className="text-gold/30" />}
        </span>
      ))}
    </nav>
  );
}
