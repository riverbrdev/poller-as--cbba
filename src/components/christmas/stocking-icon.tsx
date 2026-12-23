import type { SVGProps } from "react";
import { cn } from "@/components/lib/utils";

/**
 * Bota navideña para la navegación (pestaña y header). Mismo trazo que los íconos de lucide
 * (24x24, línea de 1.75), pero con color propio: bota roja y borde blanco, para que se note.
 */
export function StockingIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden="true" {...props} viewBox="0 0 24 24" className={cn("size-6", className)} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round">
      <path
        d="M8.5 7V13.4C8.5 14.9 7.8 15.7 6.6 16.5C4.5 17.9 4.9 21.4 7.9 21.5C9.4 21.6 10.6 20.9 11.8 19.9L14.6 17.5C15.4 16.8 15.7 16 15.7 15V7"
        className="fill-xmas-berry"
      />
      <path d="M10.4 18.6C10.9 19.4 11.5 19.8 12.2 19.9" className="stroke-white" strokeWidth={1.25} strokeLinecap="round" />
      <rect x="7" y="2.5" width="10.2" height="4.6" rx="1.6" className="fill-white" />
      <circle cx="18.6" cy="3.6" r="1.2" className="fill-xmas-gold stroke-none" />
    </svg>
  );
}
