"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ROOM_TEXT } from "./room-messages";
import type { CloseRoom, RoomSnapshot } from "./types";

type CloseRoomButtonProps = { token: string; closeRoom: CloseRoom; onClosed: (snapshot: RoomSnapshot) => void };

export function CloseRoomButton({ token, closeRoom, onClosed }: CloseRoomButtonProps) {
  const [failed, setFailed] = useState(false);
  const [isClosing, startTransition] = useTransition();

  const close = () => {
    setFailed(false);
    startTransition(async () => {
      try {
        const result = await closeRoom({ token });
        if (result.ok) onClosed(result.snapshot);
        else setFailed(true);
      } catch (caught) {
        unstable_rethrow(caught);
        setFailed(true);
      }
    });
  };

  return (
    <Dialog onOpenChange={() => setFailed(false)}>
      <DialogTrigger render={<Button variant="brand-outline" size="touch-lg" className="w-full" />}>
        {ROOM_TEXT.close}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{ROOM_TEXT.closeQuestion}</DialogTitle>
          <DialogDescription>{ROOM_TEXT.closeWarning}</DialogDescription>
        </DialogHeader>
        {failed ? <p role="alert" className="text-sm font-semibold text-destructive">{ROOM_TEXT.closeFailed}</p> : null}
        <DialogFooter>
          <DialogClose render={<Button variant="brand-outline" size="touch" />}>{ROOM_TEXT.keepOpen}</DialogClose>
          <Button variant="brand" size="touch" onClick={close} disabled={isClosing}>
            {isClosing ? ROOM_TEXT.closing : ROOM_TEXT.close}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
