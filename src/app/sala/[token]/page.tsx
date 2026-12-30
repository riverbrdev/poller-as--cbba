import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { closeRoomAction, voteRoomAction } from "@/app/_actions/rooms";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { getRoomView } from "@/app/_data/rooms";
import { ParticipateLink } from "@/components/home/site-header";
import { ROOM_TEXT } from "@/components/room/room-messages";
import { RoomView } from "@/components/room/room-view";

type RoomPageProps = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: RoomPageProps): Promise<Metadata> {
  const view = await getRoomView((await params).token);
  // El link es la llave de la sala: ni se indexa ni sale como referente.
  const shared = { robots: { index: false, follow: false }, referrer: "origin" as const };
  if (!view) {
    return { ...shared, title: `${ROOM_TEXT.notFoundTitle} · ComiDeli` };
  }
  const title = ROOM_TEXT.shareTitle;
  const names = view.snapshot.options.map((option) => option.name);
  const description = `${new Intl.ListFormat("es", { type: "disjunction" }).format(names)}. Marca lo que te sirve, sin crear cuenta.`;
  return {
    ...shared,
    title: `${title} · ComiDeli`,
    description,
    openGraph: { title, description, type: "website", locale: "es_BO", siteName: "ComiDeli" },
    twitter: { card: "summary_large_image", title, description },
  };
}

// Sin barra de pestañas: en celular, abajo solo queda el botón de votar.
export default function RoomPage({ params }: RoomPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-5 sm:px-6 sm:pt-8">
        <Suspense fallback={<div aria-hidden="true" className="h-96 animate-pulse rounded-2xl border border-line bg-white" />}>
          <Room params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Room({ params }: RoomPageProps) {
  const { token } = await params;
  const view = await getRoomView(token);
  if (!view) {
    notFound();
  }
  return (
    <RoomView
      key={token}
      token={token}
      initialSnapshot={view.snapshot}
      initialViewer={view.viewer}
      voteRoom={voteRoomAction}
      closeRoom={closeRoomAction}
    />
  );
}
