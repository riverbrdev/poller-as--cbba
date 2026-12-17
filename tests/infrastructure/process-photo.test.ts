import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processPhoto } from "@/infrastructure/photos/process-photo";

const picture = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#b91c1c" } });

async function processed(file: Uint8Array) {
  const result = await processPhoto(file);
  if (!result) throw new Error("se esperaba una foto válida");
  return sharp(result).metadata();
}

describe("processPhoto", () => {
  it.each(["jpeg", "png", "webp"] as const)("convierte %s a WebP de hasta 1200 px, sin deformar", async (format) => {
    const file = await picture(2400, 1200).toFormat(format).toBuffer();

    expect(await processed(file)).toMatchObject({ format: "webp", width: 1200, height: 600 });
  });

  it("no agranda una foto chica", async () => {
    expect(await processed(await picture(300, 200).jpeg().toBuffer())).toMatchObject({ width: 300, height: 200 });
  });

  it("endereza la foto del celular y le quita la ubicación y los demás datos (FR-024)", async () => {
    const file = await picture(800, 400)
      .withExif({
        IFD0: { Make: "Celular" },
        IFD3: { GPSLatitudeRef: "S", GPSLatitude: "17/1 23/1 0/1", GPSLongitudeRef: "W", GPSLongitude: "66/1 9/1 0/1" },
      })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    const before = await sharp(file).metadata();
    expect(before.orientation).toBe(6);
    expect(before.exif?.includes("Celular")).toBe(true);

    const after = await processed(file);
    expect(after).toMatchObject({ width: 400, height: 800 });
    expect(after.orientation).toBeUndefined();
    expect(after.exif).toBeUndefined();
    expect(after.xmp).toBeUndefined();
  });

  it("rechaza lo que no es una foto, aunque sharp sepa abrirlo", async () => {
    const jpeg = await picture(400, 400).jpeg().toBuffer();
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>';

    expect(await processPhoto(Buffer.from("<script>alert(1)</script>"))).toBeNull();
    expect(await processPhoto(Buffer.from(svg))).toBeNull();
    expect(await processPhoto(await picture(10, 10).gif().toBuffer())).toBeNull();
    expect(await processPhoto(new Uint8Array())).toBeNull();
    expect(await processPhoto(jpeg.subarray(0, 60))).toBeNull();
  });
});
