"use client";

import type { ComponentType, ReactNode, SVGProps } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Map as MapIcon, Trophy, UserRoundSearch, UsersRound } from "lucide-react";
import { cn } from "@/components/lib/utils";
import { PROFILE_HREF } from "@/components/account/routes";
import { StockingIcon } from "@/components/christmas/stocking-icon";
import { TAB_BAR_TEXT } from "./messages";
import { CHRISTMAS_HREF, FRIENDS_HREF, FRIEND_SEARCH_HREF, HOME_HREF, LOGIN_HREF, MAP_HREF, RANKING_HREF, ROOMS_HREF } from "./routes";
import { TAB_ICON_CLASS, TAB_ITEM_CLASS } from "./tab-style";
import { filterSeasonalTabs } from "./tabs";

type Tab = {
  href: string;
  label: string;
  ariaLabel?: string;
  activeHref?: string;
  /** Un ícono de lucide o uno propio con las mismas props de SVG (la bota navideña). */
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Muestra el puntito "en vivo" (el duelo). */
  live?: boolean;
};

const TABS: Tab[] = [
  { href: HOME_HREF, label: TAB_BAR_TEXT.home, icon: House },
  { href: RANKING_HREF, label: TAB_BAR_TEXT.ranking, icon: Trophy },
  { href: ROOMS_HREF, label: TAB_BAR_TEXT.rooms, icon: UsersRound },
  { href: MAP_HREF, label: TAB_BAR_TEXT.map, icon: MapIcon },
  { href: FRIEND_SEARCH_HREF, activeHref: FRIENDS_HREF, label: TAB_BAR_TEXT.friends, ariaLabel: TAB_BAR_TEXT.friendsLabel, icon: UserRoundSearch },
  { href: CHRISTMAS_HREF, label: TAB_BAR_TEXT.christmas, icon: StockingIcon },
];

/** Rutas que marcan la pestaña de la cuenta como activa. */
const ACCOUNT_PATHS = [PROFILE_HREF, LOGIN_HREF];

// Inicio solo se marca en "/" exacto; el resto también en sus subpáginas.
const isWithin = (pathname: string, href: string) =>
  pathname === href || (href !== HOME_HREF && pathname.startsWith(`${href}/`));

type BottomTabBarProps = {
  /** Pestaña de la cuenta: "Ingresar" o el menú del usuario. Llega del servidor porque depende de la sesión. */
  account: ReactNode;
  /** Si la pestaña Navidad aparece. Lo decide el servidor según la temporada; no se calcula en el cliente. */
  showChristmas?: boolean;
  showFriends?: boolean;
};

/**
 * Barra de pestañas fija abajo, solo en celular (en computadora la navegación está en el header).
 * Queda al alcance del pulgar y siempre visible, salvo cuando el teclado está abierto.
 * No se monta en calificar, login, registro ni onboarding: ahí el botón de enviar es lo único abajo.
 */
export function BottomTabBar({ account, showChristmas = true, showFriends = false }: BottomTabBarProps) {
  const pathname = usePathname();
  const isTyping = useIsTyping();

  return (
    <>
      {/* Reserva el alto de la barra al final de la página, para que no tape el pie ni la última tarjeta. */}
      <div aria-hidden="true" className="h-[calc(4.5rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label={TAB_BAR_TEXT.label}
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(27_25_23/0.06)] backdrop-blur-md md:hidden",
          isTyping && "hidden",
        )}
      >
        <ul className="mx-auto flex max-w-md items-stretch gap-1 px-2 py-1">
          {filterSeasonalTabs(TABS, showChristmas).filter((tab) => showFriends || tab.href !== FRIEND_SEARCH_HREF).map((tab) => {
            const active = isWithin(pathname, tab.activeHref ?? tab.href);
            const Icon = tab.icon;
            return (
              <li key={tab.href} data-active={active} className="flex flex-1">
                <Link
                  href={tab.href}
                  prefetch={tab.href === FRIEND_SEARCH_HREF ? false : undefined}
                  aria-label={tab.ariaLabel}
                  aria-current={active ? "page" : undefined}
                  className={TAB_ITEM_CLASS}
                >
                  <span className="relative">
                    <Icon aria-hidden="true" className={TAB_ICON_CLASS} />
                  </span>
                  {tab.label}
                </Link>
              </li>
            );
          })}
          <li data-active={ACCOUNT_PATHS.some((href) => isWithin(pathname, href))} className="flex flex-1">
            {account}
          </li>
        </ul>
      </nav>
    </>
  );
}

const TEXT_INPUT_TYPES = new Set(["text", "search", "email", "password", "tel", "url", "number"]);

function opensKeyboard(target: EventTarget | null): boolean {
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(target.type);
  return target instanceof HTMLElement && target.isContentEditable;
}

/**
 * Espera antes de volver a mostrar la barra. Al tocar un botón, el campo pierde el foco antes del clic:
 * si la barra reapareciera al instante, taparía el botón y se quedaría con el toque.
 */
const SHOW_DELAY_MS = 200;

/** true mientras hay un campo de texto con el foco: en celular eso abre el teclado y la barra estorbaría. */
function useIsTyping(): boolean {
  const [isTyping, setIsTyping] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onFocusIn = (event: FocusEvent) => {
      // Enfocar un botón (el de enviar, por ejemplo) no adelanta ni cancela la espera.
      if (!opensKeyboard(event.target)) return;
      clearTimeout(timer);
      setIsTyping(true);
    };
    const onFocusOut = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setIsTyping(false), SHOW_DELAY_MS);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);
  return isTyping;
}
