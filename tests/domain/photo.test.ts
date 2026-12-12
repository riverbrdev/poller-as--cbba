import { describe, expect, it } from "vitest";
import {
  MAX_ORIGINAL_PHOTO_BYTES,
  MAX_UPLOADED_PHOTO_BYTES,
  isAcceptedPhoto,
  isUploadablePhoto,
} from "@/domain/restaurant/photo";

describe("fotos de pollerías (FR-023)", () => {
  it.each(["image/jpeg", "image/png", "image/webp"])("acepta %s", (type) => {
    expect(isAcceptedPhoto({ type, size: 1 })).toBe(true);
  });

  it.each(["image/gif", "image/svg+xml", "image/heic", "application/pdf", ""])("rechaza «%s»", (type) => {
    expect(isAcceptedPhoto({ type, size: 1 })).toBe(false);
  });

  it("acepta hasta 10 MB al elegir y hasta 4 MB al enviar", () => {
    const type = "image/jpeg";
    expect(MAX_ORIGINAL_PHOTO_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_UPLOADED_PHOTO_BYTES).toBe(4 * 1024 * 1024);
    expect(isAcceptedPhoto({ type, size: MAX_ORIGINAL_PHOTO_BYTES })).toBe(true);
    expect(isAcceptedPhoto({ type, size: MAX_ORIGINAL_PHOTO_BYTES + 1 })).toBe(false);
    expect(isUploadablePhoto({ type, size: MAX_UPLOADED_PHOTO_BYTES })).toBe(true);
    expect(isUploadablePhoto({ type, size: MAX_UPLOADED_PHOTO_BYTES + 1 })).toBe(false);
  });

  it("rechaza un archivo vacío", () => {
    expect(isAcceptedPhoto({ type: "image/png", size: 0 })).toBe(false);
  });
});
