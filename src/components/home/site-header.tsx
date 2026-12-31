import type { ReactNode } from "react";
import Link from "next/link";
import { UserRoundSearch } from "lucide-react";
import { ACCOUNT_TEXT } from "@/components/account/messages";
import { BrandLogo } from "@/components/brand/brand-logo";
import { cn } from "@/components/lib/utils";
import { StockingIcon } from "@/components/christmas/stocking-icon";
import { CHRISTMAS_HREF, FRIEND_SEARCH_HREF, MAP_HREF, RANKING_HREF, ROOMS_HREF } from "@/components/navigation/routes";
import { buttonVariants } from "@/components/ui/button";
import { HeaderScroll } from "./header-scroll";
import { HEADER_TEXT } from "./messages";

type SiteHeaderProps = {
  /** Zona de la cuenta a la derecha: "Ingresar" o el menú del usuario. */
  account: ReactNode;
  /** Si el enlace a Navidad aparece. Lo decide el servidor según la temporada. */
  showChristmas?: boolean;
  showFriends?: boolean;
};

/** Header común de las páginas públicas. En celular solo muestra el logo; la navegación va en la barra de abajo. */
export function SiteHeader({ account, showChristmas = true, showFriends = false }: SiteHeaderProps) {
  return (
    // Fijo arriba. Su alto (--header-h, globals.css) lo usa el buscador del ranking para pegarse justo debajo.
    <header className="site-header sticky top-0 z-40 h-(--header-h) border-b border-line bg-white/90 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8 sm:py-4">
        <Link href="/" aria-label="ComiDeli, ir al inicio" className="inline-flex min-h-11 items-center gap-2.5 rounded-lg">
          <BrandLogo alt="" eager className="h-7 sm:h-9" />
          {/* Bajo 768px la etiqueta no entra en la fila: se oculta para que no haya scroll horizontal. */}
          <span className={cn("hidden rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-ink", showFriends ? "lg:inline" : "md:inline")}>Cochabamba</span>
        </Link>
        {/* Bajo 768px la navegación vive en la barra de pestañas de abajo (BottomTabBar): aquí solo queda el logo. */}
        <nav aria-label="Navegación principal" className={cn("ml-auto hidden shrink-0 items-center text-sm font-bold md:flex", showFriends ? "gap-3 lg:gap-6" : "gap-6")}>
          <Link href={RANKING_HREF} className="inline-flex min-h-11 items-center transition-colors hover:text-brand-ink">{HEADER_TEXT.restaurants}</Link>
          <Link href={ROOMS_HREF} className="inline-flex min-h-11 items-center transition-colors hover:text-brand-ink">{HEADER_TEXT.rooms}</Link>
          <Link href={MAP_HREF} className="inline-flex min-h-11 items-center transition-colors hover:text-brand-ink">{HEADER_TEXT.map}</Link>
          {showFriends && <Link href={FRIEND_SEARCH_HREF} prefetch={false} className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap transition-colors hover:text-brand-ink"><UserRoundSearch aria-hidden="true" className="size-5 shrink-0" />{HEADER_TEXT.friends}</Link>}
          {showChristmas && (
            <Link href={CHRISTMAS_HREF} className="group inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-brand-ink">
              <StockingIcon className="size-5 transition-transform group-hover:-rotate-12 motion-reduce:transition-none motion-reduce:group-hover:rotate-0" />
              {HEADER_TEXT.christmas}
            </Link>
          )}
          {account}
        </nav>
      </div>
      <HeaderScroll />
    </header>
  );
}

/** Lo que ve quien no ingresó (y lo que se muestra mientras se verifica la sesión). */
export function ParticipateLink() {
  return (
    <Link href="/login" className={cn(buttonVariants({ variant: "brand", size: "touch" }), "px-3 sm:px-4")}>
      {ACCOUNT_TEXT.participate}
    </Link>
  );
}
