/* eslint-disable @next/next/no-img-element -- ImageResponse solo entiende <img>. */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/** Lee una imagen de public/brand como data URI (ImageResponse no resuelve rutas relativas). */
async function brandImage(file: string): Promise<string> {
  const data = await readFile(join(process.cwd(), "public", "brand", file), "base64");
  return `data:image/png;base64,${data}`;
}

/** Plantilla de las imágenes para compartir: logo, título en dos líneas y la cholita. */
export async function renderShareImage(title: string, highlight: string) {
  const [logo, cholita] = await Promise.all([brandImage("comideli-logo.png"), brandImage("cholita.png")]);

  return new ImageResponse(
    <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 72, backgroundColor: "#f8f5ef", color: "#1b1917" }}>
      {/* 958×250 → 307×80 */}
      <img src={logo} alt="" width={307} height={80} />
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", fontSize: 77, fontWeight: 800, lineHeight: 1.08 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 77, fontWeight: 800, lineHeight: 1.08, color: "#bc420b" }}>{highlight}</div>
        <div style={{ display: "flex", fontSize: 25, color: "#695e55" }}>El ranking que hacemos entre todos.</div>
      </div>
      <div style={{ display: "flex", width: 640, height: 12, borderRadius: 6, backgroundColor: "#e94d0c" }} />
      {/* 488×460 → 424×400, abajo a la derecha */}
      <img src={cholita} alt="" width={424} height={400} style={{ position: "absolute", right: 56, bottom: 72 }} />
    </div>,
    SHARE_IMAGE_SIZE,
  );
}
