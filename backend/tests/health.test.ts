import { describe, expect, it } from "vitest";
import { request, useTestApp } from "./helpers.js";

describe("GET /api/health", () => {
  useTestApp();

  it("responde que el servicio está bien", async () => {
    const response = await request.get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("usa el formato de error cuando la ruta no existe", async () => {
    const response = await request.get("/api/no-existe");
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: "NOT_FOUND", message: "No se ha encontrado." },
    });
  });
});
