"use client";

import { useCallback, useState } from "react";
import Image, { type ImageProps } from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/components/lib/utils";

/** La foto siempre ocupa su contenedor (`fill`), que ya define el tamaño: así nada salta al llegar. */
type PhotoImageProps = Omit<ImageProps, "fill" | "ref">;

/** `waiting`: aún no llega · `hidden`: aún no llega y se oculta para aparecer con fundido. */
type PhotoStatus = "waiting" | "hidden" | "loaded" | "error";

/**
 * Foto de un local con esqueleto mientras carga. El contenedor debe ser `relative` y tener tamaño.
 * El brillo va detrás de la imagen, así que sin JavaScript (o antes de hidratar) la foto se ve igual.
 */
export function PhotoImage(props: PhotoImageProps) {
  // Al cambiar de foto (por ejemplo, otro resultado de la ruleta) se empieza de cero.
  return <Photo key={typeof props.src === "string" ? props.src : undefined} {...props} />;
}

function Photo({ className, alt, ...props }: PhotoImageProps) {
  const [status, setStatus] = useState<PhotoStatus>("waiting");
  // Las fotos urgentes (LCP) nunca se ocultan: se pintan apenas llegan.
  const urgent = Boolean(props.priority || props.preload) || props.loading === "eager";

  // Se revisa el <img> al montarlo: una foto en caché o ya fallada puede no volver a disparar eventos.
  // Con Cache Components esto se repite cada vez que se vuelve a la página.
  const watch = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return;
      const settle = () => setStatus(img.naturalWidth > 0 ? "loaded" : "error");
      if (img.complete) {
        settle();
        return;
      }
      if (!urgent) setStatus("hidden");
      img.addEventListener("load", settle);
      img.addEventListener("error", settle);
      return () => {
        img.removeEventListener("load", settle);
        img.removeEventListener("error", settle);
      };
    },
    [urgent],
  );

  return (
    <>
      {status === "waiting" || status === "hidden" ? (
        <span aria-hidden="true" data-photo-skeleton="" className="photo-shimmer absolute inset-0" />
      ) : null}
      {status === "error" ? (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-photo-placeholder text-brand-ink/60">
          <ImageOff className="size-1/3 max-h-10 max-w-10" />
        </span>
      ) : null}
      <Image
        {...props}
        alt={alt}
        ref={watch}
        fill
        className={cn(
          className,
          // `scale` sigue en la transición para no perder el zoom al pasar el mouse.
          status === "loaded" && "transition-[opacity,scale] duration-500 motion-reduce:transition-none",
          (status === "hidden" || status === "error") && "opacity-0",
        )}
      />
    </>
  );
}
