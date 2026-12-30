import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppTabBar } from "@/app/_components/app-tab-bar";
import { HeaderAccount } from "@/app/_components/header-account";
import { SeasonalSiteHeader } from "@/app/_components/seasonal-site-header";
import { getMyRooms } from "@/app/_data/rooms";
import { ParticipateLink } from "@/components/home/site-header";
import { cn } from "@/components/lib/utils";
import { LOGIN_HREF, NEW_ROOM_HREF, ROOMS_HREF } from "@/components/navigation/routes";
import { CREATE_TEXT } from "@/components/room/create-messages";
import { MyRoomsList } from "@/components/room/my-rooms-list";
import { buttonVariants } from "@/components/ui/button";
import { auth } from "@/composition/auth";

export const metadata: Metadata = {
  title: "Salas · ComiDeli",
  description: CREATE_TEXT.roomsLead,
  robots: { index: false, follow: false },
};

export default function RoomsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SeasonalSiteHeader account={<Suspense fallback={<ParticipateLink />}><HeaderAccount /></Suspense>} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 md:py-10">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{CREATE_TEXT.roomsTitle}</h1>
        <p className="mt-1 text-base text-ink-muted">{CREATE_TEXT.roomsLead}</p>
        <Suspense fallback={<div aria-hidden="true" className="mt-6 h-40 animate-pulse rounded-2xl border border-line bg-white" />}>
          <MyRooms />
        </Suspense>
      </main>
      <AppTabBar />
    </div>
  );
}

const PRIMARY = cn(buttonVariants({ variant: "brand", size: "touch-lg" }), "w-full");

async function MyRooms() {
  await connection();
  const session = await auth();
  if (!session?.user.id) {
    return (
      <div className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-soft">
        <p className="text-sm text-ink-muted">{CREATE_TEXT.signInLead}</p>
        <Link href={`${LOGIN_HREF}?callbackUrl=${encodeURIComponent(ROOMS_HREF)}`} className={cn(PRIMARY, "mt-4")}>
          {CREATE_TEXT.signIn}
        </Link>
      </div>
    );
  }

  const rooms = await getMyRooms();
  const groups = [
    { title: CREATE_TEXT.openRooms, rooms: rooms.filter((room) => room.status === "open") },
    { title: CREATE_TEXT.closedRooms, rooms: rooms.filter((room) => room.status === "closed") },
  ].filter((group) => group.rooms.length > 0);

  return (
    <>
      <Link href={NEW_ROOM_HREF} className={cn(PRIMARY, "mt-5")}>{CREATE_TEXT.create}</Link>
      {groups.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-line bg-white p-6 text-center">
          <p className="font-extrabold">{CREATE_TEXT.emptyTitle}</p>
          <p className="mt-1 text-sm text-ink-muted">{CREATE_TEXT.emptyLead}</p>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.title} className="mt-8">
            <h2 className="mb-3 text-lg font-extrabold tracking-tight">{group.title}</h2>
            <MyRoomsList rooms={group.rooms} />
          </section>
        ))
      )}
    </>
  );
}
