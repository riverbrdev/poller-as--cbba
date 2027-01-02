"use client";

import { type SubmitEvent, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function FriendSearchForm({ query }: { query: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams({
      tab: "search",
      q: String(formData.get("q") ?? ""),
    });
    startTransition(() => router.push(`/amigos?${params.toString()}`));
  }

  return (
    <form action="/amigos" method="get" onSubmit={handleSubmit} className="flex flex-wrap gap-2">
      <input type="hidden" name="tab" value="search" />
      <label className="sr-only" htmlFor="friend-search">Buscar por nombre de usuario</label>
      <Input
        key={query}
        id="friend-search"
        name="q"
        defaultValue={query}
        placeholder="Buscar por @usuario"
        minLength={3}
        maxLength={21}
        required
        className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-base outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand-ink"
      />
      <Button type="submit" variant="brand" size="touch" disabled={pending} aria-live="polite">
        <Search aria-hidden="true" />{pending ? "Buscando…" : "Buscar"}
      </Button>
    </form>
  );
}