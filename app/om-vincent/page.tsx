import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Vincent Lindell – Skaparen av NolleDansa",
  description: "Om Vincent Lindell och tanken bakom NolleDansa.",
};

export default function AboutVincentPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
      <article className="grid items-start gap-8 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-12">
        <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <Image
            src="/vincent.jpg"
            alt="Vincent Lindell i rosa peppjacka och nollningskläder"
            width={1620}
            height={1620}
            sizes="(max-width: 768px) min(100vw - 32px, 448px), 420px"
            preload
            className="h-auto w-full"
          />
        </div>

        <div className="space-y-6 md:py-3">
          <header className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Vincent Lindell</h1>
            <p className="text-lg text-gray-600">Datateknik · D23</p>
          </header>

          <div className="rounded-xl border border-brand-200 bg-brand-50 px-5 py-4">
            <p className="text-sm font-medium text-gray-600">Øverpeppare 2026</p>
            <p className="mt-1 text-lg font-semibold text-gray-900">Show De La Pepp</p>
          </div>

          <div className="space-y-4 text-base leading-7 text-gray-700">
            <p>
              Jag skapade NolleDansa eftersom jag själv upplevde att det var svårt
              att hitta och öva på nolledanser. Jag ville samla dem på ett ställe
              och göra det enklare för alla att lära sig stegen.
            </p>
            <p>
              Därför går det att dela upp danserna i mindre delar och öva på en
              del i taget. Med tiden har sidan också vuxit med sektionsramsor och
              ett bildarkiv med pepp och phøs genom åren.
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
