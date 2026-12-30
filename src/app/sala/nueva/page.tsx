import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChevronLeft } from "lucide-react";
import { closeRoomAction, createRoomAction } from "@/app/_actions/rooms";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { getRoomCandidates } from "@/app/_data/rooms";
import { ParticipateLink } from "@/components/home/site-header";
import { LOGIN_HREF, NEW_ROOM_HREF, ROOMS_HREF } from "@/components/navigation/routes";
import { CREATE_TEXT } from "@/components/room/create-messages";
import { CreateRoomForm } from "@/components/room/create-room-form";
import { auth } from "@/composition/auth";

export const metadata: Metadata = {
  title: "Nueva sala · ComiDeli",
  description: CREATE_TEXT.roomsLead,
  robots: { index: false, follow: false },
};

// Sin barra de pestañas: en celular, abajo solo queda "Crear sala".
export default function NewRoomPage() {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-4 sm:px-6">
        <Link href={ROOMS_HREF} className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-bold text-brand-ink">
          <ChevronLeft aria-hidden="true" className="size-4" />
          {CREATE_TEXT.back}
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{CREATE_TEXT.newTitle}</h1>
        <p className="mt-1 mb-4 text-base text-ink-muted">{CREATE_TEXT.newLead}</p>
        <Suspense fallback={<div aria-hidden="true" className="h-96 animate-pulse rounded-2xl border border-line bg-white" />}>
          <NewRoomForm />
        </Suspense>
      </main>
    </div>
  );
}

/** Segunda verificación en el servidor: el proxy solo redirige, no autoriza. */
async function NewRoomForm() {
  await connection();
  const session = await auth();
  const callbackUrl = encodeURIComponent(NEW_ROOM_HREF);
  if (!session?.user.id) {
    redirect(`${LOGIN_HREF}?callbackUrl=${callbackUrl}`);
  }
  if (!session.user.username) {
    redirect(`/onboarding/username?callbackUrl=${callbackUrl}`);
  }
  return <CreateRoomForm candidates={await getRoomCandidates()} createRoom={createRoomAction} closeRoom={closeRoomAction} />;
}
