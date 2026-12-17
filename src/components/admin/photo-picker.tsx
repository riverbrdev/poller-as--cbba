"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, RefreshCw, X } from "lucide-react";
import { PHOTO_TYPES, isAcceptedPhoto } from "@/domain/restaurant/photo";
import { FormAlert } from "@/components/suggestion/form-alert";
import { Button } from "@/components/ui/button";
import { PHOTO_TEXT } from "./messages";
import { resizePhoto } from "./resize-photo";

type PhotoPickerProps = {
  disabled: boolean;
  /** Foto ya achicada y lista para enviar, o `null` si no hay. */
  onChange: (photo: File | null) => void;
  /** Avisa mientras se prepara la foto, para no enviar el formulario sin ella. */
  onBusyChange: (busy: boolean) => void;
};

/** Selector de foto con vista previa. "Quitar" solo descarta la elegida: no borra nada publicado. */
export function PhotoPicker({ disabled, onChange, onBusyChange }: PhotoPickerProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const labelId = useId();

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const pick = async (file: File) => {
    setInvalid(false);
    setPreparing(true);
    onBusyChange(true);
    const photo = isAcceptedPhoto(file) ? await resizePhoto(file) : null;
    setPreparing(false);
    onBusyChange(false);
    if (!photo) {
      // Si ya había una foto buena, se conserva.
      setInvalid(true);
      return;
    }
    setPreview(URL.createObjectURL(photo));
    onChange(photo);
  };
  const clear = () => {
    setPreview(null);
    setInvalid(false);
    onChange(null);
  };
  const blocked = disabled || preparing;

  return (
    <div role="group" aria-labelledby={labelId} className="grid gap-3">
      <p id={labelId} className="text-sm font-semibold">
        {PHOTO_TEXT.label} <span className="font-normal text-ink-muted">{PHOTO_TEXT.optional}</span>
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Se vacía para poder elegir el mismo archivo otra vez.
          event.target.value = "";
          if (file) void pick(file);
        }}
      />
      {preview ? (
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-line bg-surface-soft">
          <Image src={preview} alt={PHOTO_TEXT.previewAlt} fill unoptimized className="object-contain" />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="brand-outline" size="touch" disabled={blocked} onClick={() => inputRef.current?.click()}>
          {preview ? <RefreshCw aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
          {preparing ? PHOTO_TEXT.preparing : preview ? PHOTO_TEXT.change : PHOTO_TEXT.choose}
        </Button>
        {preview ? (
          <Button type="button" variant="brand-outline" size="touch" disabled={blocked} onClick={clear}>
            <X aria-hidden="true" />
            {PHOTO_TEXT.remove}
          </Button>
        ) : null}
      </div>
      {invalid ? <FormAlert>{PHOTO_TEXT.invalid}</FormAlert> : null}
    </div>
  );
}
