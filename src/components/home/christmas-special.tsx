import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export function ChristmasSpecial() {
  return (
    <section aria-labelledby="christmas-special-title" className="relative overflow-hidden bg-[#6f1820] text-white">
      <ChristmasBranches />
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)] lg:gap-14 lg:py-16">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[#f6d98b]/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-[#f6d98b]">
            <Sparkles size={14} aria-hidden="true" />
            Especial Navidad
          </p>
          <h2 id="christmas-special-title" className="mt-4 max-w-xl text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
            ¿Cuál es el mejor panetón de Cochabamba?
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-7 text-white/80 sm:text-base">
            Vota por tu panetón favorito y ayúdanos a elegir el sabor de esta Navidad.
          </p>
          <Link
            href="/especial-navidad"
            className={cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "mt-7 bg-[#f6d98b] text-[#56131a] hover:bg-[#ffe8aa]")}
          >
            Votar por mi favorito
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>

        <div className="relative mx-auto w-full max-w-xs lg:justify-self-end" aria-hidden="true">
          <div className="absolute inset-5 rounded-full bg-[#f6d98b]/15 blur-2xl" />
          <Image src="/paneton-navidad.svg" alt="" width={360} height={300} className="relative h-auto w-full drop-shadow-2xl" />
        </div>
      </div>
    </section>
  );
}

function ChristmasBranches() {
  return (
    <>
      <BranchDecoration className="top-0" />
      <BranchDecoration className="bottom-0 rotate-180" />
    </>
  );
}

function BranchDecoration({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 h-20 opacity-90 ${className}`}>
      <svg viewBox="0 0 1200 100" preserveAspectRatio="none" className="h-full w-full">
        <path d="M0 14C90 54 130 50 208 20C270-4 328 8 390 39C450 69 505 67 566 29" stroke="#1f5b3a" strokeWidth="8" strokeLinecap="round" fill="none" />
        <path d="M1200 14C1110 54 1070 50 992 20C930-4 872 8 810 39C750 69 695 67 634 29" stroke="#1f5b3a" strokeWidth="8" strokeLinecap="round" fill="none" />
        <path d="M35 24L72 4M70 39L111 16M145 43L174 17M1165 24L1128 4M1130 39L1089 16M1055 43L1026 17" stroke="#34764b" strokeWidth="5" strokeLinecap="round" />
        <circle cx="72" cy="24" r="6" fill="#f6d98b" /><circle cx="174" cy="31" r="6" fill="#d94b45" />
        <circle cx="111" cy="34" r="5" fill="#f6d98b" /><circle cx="1128" cy="24" r="6" fill="#f6d98b" />
        <circle cx="1026" cy="31" r="6" fill="#d94b45" /><circle cx="1089" cy="34" r="5" fill="#f6d98b" />
      </svg>
    </div>
  );
}
