import { del, put } from "@vercel/blob";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBlobPhotoStore } from "@/infrastructure/photos/blob-photo-store";

vi.mock("@vercel/blob", () => ({ put: vi.fn(), del: vi.fn() }));

const HOST = "tienda.public.blob.vercel-storage.com";
const store = createBlobPhotoStore({ token: "token", hostname: HOST });
const photo = () => sharp({ create: { width: 10, height: 10, channels: 3, background: "red" } }).jpeg().toBuffer();

const uploadsTo = (host: string) =>
  vi.mocked(put).mockImplementation(async (pathname) => ({ url: `https://${host}/${pathname}` }) as never);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  uploadsTo(HOST);
});
afterEach(() => {
  vi.resetAllMocks();
});

describe("createBlobPhotoStore", () => {
  it("publica un WebP con un nombre distinto cada vez", async () => {
    const [first, second] = [await store.save(await photo()), await store.save(await photo())];

    expect(first).toMatchObject({ ok: true, url: expect.stringMatching(/^https:\/\/tienda\..+\/pollerias\/[\w-]+\.webp$/) });
    expect(second).not.toEqual(first);
    expect(put).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Buffer),
      expect.objectContaining({ access: "public", contentType: "image/webp" }),
    );
  });

  it("no sube nada si el archivo no es una foto", async () => {
    expect(await store.save(Buffer.from("hola"))).toEqual({ ok: false, error: "invalid_photo" });
    expect(put).not.toHaveBeenCalled();
  });

  it("avisa si Blob falla o si falta configurarlo", async () => {
    vi.mocked(put).mockRejectedValue(new Error("caído"));
    const unconfigured = createBlobPhotoStore({ token: undefined, hostname: undefined });

    expect(await store.save(await photo())).toEqual({ ok: false, error: "photo_upload_failed" });
    expect(await unconfigured.save(await photo())).toEqual({ ok: false, error: "photo_upload_failed" });
    expect(put).toHaveBeenCalledTimes(1);
  });

  it("no publica una foto de un dominio que next/image rechazaría", async () => {
    uploadsTo("otra.public.blob.vercel-storage.com");

    expect(await store.save(await photo())).toEqual({ ok: false, error: "photo_upload_failed" });
    expect(del).toHaveBeenCalledTimes(1);
  });

  it("borra solo las fotos del almacén propio, y un fallo no lanza error", async () => {
    await store.remove("/pollerias/vizzios.webp");
    await store.remove("https://otra.public.blob.vercel-storage.com/a.webp");
    expect(del).not.toHaveBeenCalled();

    vi.mocked(del).mockRejectedValue(new Error("caído"));
    await expect(store.remove(`https://${HOST}/a.webp`)).resolves.toBeUndefined();
    expect(del).toHaveBeenCalledTimes(1);
  });
});
