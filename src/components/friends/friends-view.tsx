import Link from "next/link";
import { Search, UsersRound } from "lucide-react";
import type { FriendshipList, FriendshipPage } from "@/application/ports/friendship-repository";
import { publicProfileHref } from "@/components/favorites/public-profile-href";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FriendshipControls, type FriendshipAction } from "./friendship-controls";

const tabs: { id: FriendshipList; label: string }[] = [
  { id: "friends", label: "Mis amigos" }, { id: "requests", label: "Solicitudes" }, { id: "search", label: "Buscar" },
];

function href(tab: FriendshipList, q = "", offset = 0) {
  const params = new URLSearchParams({ tab });
  if (q) params.set("q", q);
  if (offset) params.set("offset", String(offset));
  return `/amigos?${params}`;
}

export function FriendsView({ tab, query, page, offset, incoming, action, notice }: { tab: FriendshipList; query: string; page: FriendshipPage; offset: number; incoming: number; action: FriendshipAction; notice?: string }) {
  const empty = tab === "friends" ? "Todavía no tienes amigos. Busca a alguien para empezar." : tab === "requests" ? "No tienes solicitudes pendientes." : query ? "No encontramos usuarios con ese nombre." : "Escribe al menos 3 caracteres del @usuario.";
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3"><UsersRound size={28} className="text-brand-ink" aria-hidden="true"/><h1 className="text-3xl font-black tracking-tight">Amigos</h1></div>
      <nav aria-label="Amigos" className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-white p-1">
        {tabs.map(item => <Link key={item.id} prefetch={false} href={href(item.id)} aria-current={tab === item.id ? "page" : undefined} className={`flex min-h-11 flex-wrap items-center justify-center gap-1 rounded-lg px-1 text-center text-xs font-bold sm:text-sm ${tab === item.id ? "bg-brand-soft text-brand-ink" : "text-ink-muted hover:bg-brand-soft"}`}>{item.label}{item.id === "requests" && incoming > 0 && <span className="rounded-full bg-brand-ink px-1.5 py-0.5 text-xs text-white">{incoming}</span>}</Link>)}
      </nav>
      {tab === "search" && <form action="/amigos" method="get" className="flex flex-wrap gap-2"><input type="hidden" name="tab" value="search"/><label className="sr-only" htmlFor="friend-search">Buscar por nombre de usuario</label><Input key={query} id="friend-search" name="q" defaultValue={query} placeholder="Buscar por @usuario" minLength={3} maxLength={21} required className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-base outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand-ink"/><Button type="submit" variant="brand" size="touch"><Search aria-hidden="true"/>Buscar</Button></form>}
      {notice ? <p role="status" className="rounded-xl border border-line bg-white p-4 text-sm text-ink-muted">{notice}</p> : <>
        {page.people.length === 0 && <p className="rounded-xl border border-line bg-white p-5 text-sm text-ink-muted">{empty}</p>}
        <ul className="space-y-3">{page.people.map(person => <li key={person.username} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-3 shadow-soft sm:p-4"><Link href={publicProfileHref(person.username)} className="flex min-h-11 min-w-0 items-center gap-3 font-bold text-brand-ink hover:underline"><span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-lg font-black">{person.username[0]?.toUpperCase()}</span><span className="wrap-anywhere">@{person.username}</span></Link><FriendshipControls username={person.username} state={person.state} action={action}/></li>)}</ul>
        {(offset > 0 || page.hasMore) && <nav aria-label="Paginación" className="flex flex-wrap justify-between gap-2">{offset > 0 && <Link prefetch={false} href={href(tab, query, Math.max(0, offset - 20))} className="inline-flex min-h-11 items-center rounded-xl border border-line bg-white px-4 text-sm font-bold">Anterior</Link>}{page.hasMore && <Link prefetch={false} href={href(tab, query, offset + 20)} className="ml-auto inline-flex min-h-11 items-center rounded-xl border border-line bg-white px-4 text-sm font-bold">Siguiente</Link>}</nav>}
      </>}
    </section>
  );
}
