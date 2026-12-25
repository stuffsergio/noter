import { describe, expect, it } from "vitest";
import { zipEntries } from "../src/markdown/export-zip.js";

describe("export zip", () => {
  it("genera un zip PK con al menos una entrada", async () => {
    const buffer = await zipEntries([{ path: "Uno.md", content: "# Hola\n" }]);
    expect(buffer[0]).toBe(0x50);
    expect(buffer[1]).toBe(0x4b);
  });
});