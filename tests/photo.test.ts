import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { processPhoto } from "@/server/community";

describe("photo processing", () => {
  it("strips EXIF/GPS metadata and re-encodes as JPEG", async () => {
    const withExif = await sharp({ create: { width: 64, height: 48, channels: 3, background: "#3d6b55" } })
      .jpeg()
      .withMetadata({ exif: { IFD0: { Artist: "Someone", Copyright: "x" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "51/1 6/1 0/1" } } })
      .toBuffer();
    expect((await sharp(withExif).metadata()).exif).toBeDefined();
    const out = await processPhoto(withExif);
    const meta = await sharp(out.data).metadata();
    expect(meta.format).toBe("jpeg");
    expect(meta.exif).toBeUndefined();
    expect(meta.icc).toBeUndefined();
    expect(out.width).toBe(64);
  });
  it("rejects non-images", async () => {
    await expect(processPhoto(Buffer.from("<script>alert(1)</script>"))).rejects.toThrow();
  });
});
