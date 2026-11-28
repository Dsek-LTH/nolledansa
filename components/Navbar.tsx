"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquareText, Music2, Upload } from "lucide-react";

function PeppIcon({ className }: { className?: string }) {
  return <span aria-hidden="true" className={className} style={{ backgroundColor: "currentColor", mask: "url(/icons/pepp.png) center / contain no-repeat", WebkitMask: "url(/icons/pepp.png) center / contain no-repeat" }} />;
}

function PhosIcon({ className }: { className?: string }) {
  return <span aria-hidden="true" className={className} style={{ backgroundColor: "currentColor", mask: "url(/icons/phos.png) center / contain no-repeat", WebkitMask: "url(/icons/phos.png) center / contain no-repeat" }} />;
}

const tabs = [
  { href: "/danser", label: "Danser", mobileLabel: "Danser", icon: Music2 },
  { href: "/sektionsramsor", label: "Sektionsramsor", mobileLabel: "Ramsor", icon: MessageSquareText },
  { href: "/pepp", label: "Pepp", mobileLabel: "Pepp", icon: PeppIcon },
  { href: "/phos", label: "Phøs", mobileLabel: "Phøs", icon: PhosIcon },
];

export default function Navbar() {
  const pathname = usePathname();
  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`) || (href === "/danser" && pathname.startsWith("/dance/"));
  }

  return <>
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 lg:justify-start lg:gap-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-2xl font-bold text-brand-700 lg:text-xl">
          <Music2 className="h-8 w-8 lg:h-6 lg:w-6" aria-hidden="true" />
          NolleDansa
        </Link>
        <nav aria-label="Huvudnavigation" className="hidden items-center gap-5 lg:flex">
          {tabs.map(({ href, label }) => <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} className={`text-sm font-medium transition-colors hover:text-brand-700 ${isActive(href) ? "text-brand-700" : "text-gray-700"}`}>{label}</Link>)}
        </nav>
        <div className="flex shrink-0 items-center gap-4 lg:ml-auto">
          <Link href="/admin" className="hidden text-sm text-gray-400 transition-colors hover:text-gray-600 lg:block">Admin</Link>
          <Link href="/upload" aria-label="Ladda upp dans" className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-brand-600 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 lg:w-auto lg:px-4">
            <Upload className="h-5 w-5 lg:hidden" aria-hidden="true" />
            <span className="hidden lg:inline">Ladda upp dans</span>
          </Link>
        </div>
      </div>
    </header>
    <nav aria-label="Mobilnavigation" className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.05)] lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-2">
        {tabs.map(({ href, label, mobileLabel, icon: Icon }) => {
          const active = isActive(href);
          return <Link key={href} href={href} aria-label={label} aria-current={active ? "page" : undefined} className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-400 ${active ? "bg-brand-50 text-brand-700" : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"}`}>
            <Icon className="h-6 w-6" strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
            <span>{mobileLabel}</span>
          </Link>;
        })}
      </div>
    </nav>
  </>;
}
