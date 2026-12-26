"use client";

import { useId, useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { CheckIcon, ChevronLeftIcon, ExternalLinkIcon, MapPinIcon } from "lucide-react";
import { MapCanvas } from "@/components/map/map-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/components/lib/utils";
import type { Coordinates } from "@/domain/restaurant/location";
import { ADMIN_LOCATION_TEXT as TEXT } from "./location-messages";

export type LocationAdminRestaurant = {
  restaurantId: string;
  name: string;
  zone: string;
  status: "active" | "hidden";
  location: Coordinates | null;
};

type Failure = { ok: false; error: string };

export type LocationPanelProps = {
  restaurants: readonly LocationAdminRestaurant[];
  previewAction: (input: { text: string }) => Promise<{ ok: true; location: Coordinates } | Failure>;
  saveAction: (input: { restaurantId: string; latitude: number; longitude: number }) => Promise<{ ok: true } | Failure>;
  hrefs: { back: string };
};

const formatPoint = ({ latitude, longitude }: Coordinates) => `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

const searchUrl = ({ name, zone }: LocationAdminRestaurant) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${zone} Cochabamba`)}`;

/** Lista de locales para ponerles su punto en el mapa: pegar, ver y guardar. */
export function LocationPanel({ restaurants, previewAction, saveAction, hrefs }: LocationPanelProps) {
  // El orden se fija al entrar (sin ubicación primero): al guardar, la fila no salta de lugar.
  const [order] = useState(() =>
    [...restaurants].sort((a, b) => Number(a.location !== null) - Number(b.location !== null)).map((item) => item.restaurantId),
  );
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, Coordinates>>({});
  // Con un pedido en curso no se cierra ni se cambia de fila: su error se perdería.
  const [busy, setBusy] = useState(false);

  const rank = (id: string) => (order.indexOf(id) + 1 || order.length + 1);
  const rows = [...restaurants]
    .sort((a, b) => rank(a.restaurantId) - rank(b.restaurantId))
    .map((item) => ({ ...item, location: saved[item.restaurantId] ?? item.location }));
  const missing = rows.filter((item) => !item.location).length;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={hrefs.back} className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start text-sm font-semibold text-brand-ink hover:underline">
          <ChevronLeftIcon aria-hidden="true" className="size-4" />
          {TEXT.back}
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight">{TEXT.title}</h1>
        <p className="text-sm leading-relaxed text-ink-muted">{TEXT.help}</p>
      </header>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-5 text-sm text-ink-muted">{TEXT.empty}</p>
      ) : (
        <>
          <p aria-live="polite" className="text-sm font-bold">
            {TEXT.missing(missing)}
          </p>
          <ul className="flex flex-col gap-2">
            {rows.map((restaurant) => {
              const id = restaurant.restaurantId;
              return (
                <LocationRow
                  key={id}
                  restaurant={restaurant}
                  open={openId === id}
                  locked={busy}
                  onBusy={setBusy}
                  justSaved={id in saved}
                  draft={drafts[id] ?? ""}
                  onDraft={(text) => setDrafts((current) => ({ ...current, [id]: text }))}
                  onToggle={() => setOpenId((current) => (current === id ? null : id))}
                  onSaved={(location) => {
                    setSaved((current) => ({ ...current, [id]: location }));
                    setDrafts((current) => ({ ...current, [id]: "" }));
                    setOpenId((current) => (current === id ? null : current));
                  }}
                  previewAction={previewAction}
                  saveAction={saveAction}
                />
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

type LocationRowProps = {
  restaurant: LocationAdminRestaurant;
  open: boolean;
  locked: boolean;
  onBusy: (busy: boolean) => void;
  justSaved: boolean;
  draft: string;
  onDraft: (text: string) => void;
  onToggle: () => void;
  onSaved: (location: Coordinates) => void;
  previewAction: LocationPanelProps["previewAction"];
  saveAction: LocationPanelProps["saveAction"];
};

function LocationRow({ restaurant, open, locked, justSaved, onToggle, ...editor }: LocationRowProps) {
  const editorId = useId();
  const { name, zone, status, location } = restaurant;

  return (
    <li className={cn("rounded-2xl border bg-white shadow-soft", open ? "border-brand-ink" : "border-line")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? editorId : undefined}
        onClick={onToggle}
        disabled={locked}
        className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-2xl p-3 disabled:cursor-wait text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-extrabold break-words text-ink">{name}</span>
          <span className="block text-xs break-words text-ink-muted">{zone}</span>
          <span className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-bold">
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5", location ? "bg-surface-soft text-ink-muted" : "bg-brand-soft text-brand-ink")}>
              {location ? <CheckIcon aria-hidden="true" className="size-3" /> : <MapPinIcon aria-hidden="true" className="size-3" />}
              {location ? TEXT.located : TEXT.noLocation}
            </span>
            {status === "hidden" ? <span className="rounded-full border border-line-strong px-2 py-px text-ink-muted">{TEXT.hidden}</span> : null}
          </span>
        </span>
        <span className="shrink-0 text-sm font-bold text-brand-ink">{open ? TEXT.close : location ? TEXT.change : TEXT.add}</span>
      </button>

      {open ? (
        <LocationEditor id={editorId} restaurant={restaurant} {...editor} />
      ) : justSaved ? (
        <p role="status" className="border-t border-line px-3 py-2.5 text-sm font-semibold text-brand-ink">
          {status === "hidden" ? TEXT.savedHidden : TEXT.saved}
        </p>
      ) : null}
    </li>
  );
}

type LocationEditorProps = Pick<LocationRowProps, "restaurant" | "draft" | "onDraft" | "onBusy" | "onSaved" | "previewAction" | "saveAction"> & {
  id: string;
};

function LocationEditor({ id, restaurant, draft, onDraft, onBusy, onSaved, previewAction, saveAction }: LocationEditorProps) {
  const fieldId = useId();
  const noteId = useId();
  const [point, setPoint] = useState<Coordinates | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewing, startPreview] = useTransition();
  const [saving, startSave] = useTransition();
  const busy = previewing || saving;

  const preview = (event: FormEvent) => {
    event.preventDefault();
    setPoint(null);
    setError(null);
    if (!draft.trim()) {
      setError(TEXT.required);
      return;
    }
    onBusy(true);
    startPreview(async () => {
      try {
        const result = await previewAction({ text: draft });
        if (result.ok) setPoint(result.location);
        else setError(result.error);
      } catch {
        setError(TEXT.offline);
      } finally {
        onBusy(false);
      }
    });
  };

  const save = () => {
    if (!point) return;
    setError(null);
    onBusy(true);
    startSave(async () => {
      try {
        const result = await saveAction({ restaurantId: restaurant.restaurantId, ...point });
        if (result.ok) onSaved(point);
        else setError(result.error);
      } catch {
        setError(TEXT.offline);
      } finally {
        onBusy(false);
      }
    });
  };

  return (
    <div id={id} className="flex flex-col gap-3 border-t border-line p-3">
      {restaurant.location ? <p className="text-xs break-words text-ink-muted tabular-nums">{TEXT.current(formatPoint(restaurant.location))}</p> : null}
      <form onSubmit={preview} noValidate className="flex flex-col gap-2">
        <Label htmlFor={fieldId} className="font-bold">
          {TEXT.field}
        </Label>
        <Input
          id={fieldId}
          value={draft}
          onChange={(event) => {
            // Si cambia el texto, el punto que se veía ya no vale.
            onDraft(event.target.value);
            setPoint(null);
            setError(null);
          }}
          readOnly={busy}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={2000}
          aria-invalid={error && !point ? true : undefined}
          aria-describedby={noteId}
          className="h-11 rounded-xl bg-white"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <p id={noteId} className="text-xs text-ink-muted">{TEXT.example}</p>
          <a href={searchUrl(restaurant)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand-ink hover:underline">
            {TEXT.search}
            <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
          </a>
        </div>
        <Button type="submit" variant={point ? "brand-outline" : "brand"} size="touch" disabled={busy} aria-busy={previewing || undefined} className="w-full cursor-pointer sm:w-auto sm:self-start">
          {previewing ? TEXT.previewing : TEXT.preview}
        </Button>
      </form>

      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-white px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {point ? (
        <>
          <p role="status" className="text-sm font-semibold break-words">
            {TEXT.found(formatPoint(point))}
          </p>
          <PointPreview name={restaurant.name} point={point} />
          <Button type="button" variant="brand" size="touch-lg" onClick={save} disabled={busy} aria-busy={saving || undefined} className="w-full cursor-pointer">
            {saving ? TEXT.saving : TEXT.save}
          </Button>
        </>
      ) : null}
    </div>
  );
}

function PointPreview({ name, point }: { name: string; point: Coordinates }) {
  const [failed, setFailed] = useState(false);
  // MapCanvas vuelve a centrar con cada objeto nuevo: solo cambia cuando cambia el punto.
  const focus = useMemo(() => ({ ...point }), [point]);
  const markers = useMemo(
    () => [
      {
        id: "preview",
        location: point,
        label: TEXT.marker(name),
        priority: 1,
        content: (
          <span className="grid size-8 place-items-center rounded-full border-[3px] border-white bg-brand-dark shadow-card-hover">
            <span className="size-2 rounded-full bg-white" />
          </span>
        ),
      },
    ],
    [name, point],
  );

  if (failed) {
    return (
      <p role="alert" className="rounded-xl border border-line-strong bg-brand-soft px-3 py-2 text-sm font-semibold">
        {TEXT.mapFailed}
      </p>
    );
  }
  return (
    <div className="h-64 overflow-hidden rounded-xl border border-line">
      <MapCanvas markers={markers} focus={focus} onSelect={() => {}} onError={() => setFailed(true)} />
    </div>
  );
}
