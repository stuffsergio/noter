import { ApiError } from "./client.js";

const baseUrl = import.meta.env.VITE_API_URL || "/api";

function parseFilename(header) {
  if (!header) return null;
  const encoded = /filename\*\s*=\s*UTF-8''([^;\s]+)/i.exec(header);
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1]);
    } catch {
      return encoded[1];
    }
  }
  const match = /filename="([^"]+)"/i.exec(header);
  return match?.[1] ?? null;
}

async function failFrom(response) {
  const data = await response.json().catch(() => null);
  const error = data?.error ?? {};
  throw new ApiError(
    response.status,
    error.code ?? "INTERNAL_ERROR",
    error.message ?? "Algo ha fallado.",
    error.fields,
  );
}

export async function exportDocumentMarkdown(documentId, content) {
  const body = content ? { content } : {};
  let response;
  try {
    response = await fetch(`${baseUrl}/documents/${documentId}/export/markdown`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "No se ha podido conectar.");
  }
  if (!response.ok) await failFrom(response);
  return {
    blob: await response.blob(),
    filename: parseFilename(response.headers.get("Content-Disposition")),
  };
}

export async function flushExportDocument(documentId) {
  let response;
  try {
    response = await fetch(`${baseUrl}/documents/${documentId}/export/flush`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "No se ha podido conectar.");
  }
  if (!response.ok) await failFrom(response);
  return response.json();
}

export async function exportAllMarkdownZip() {
  let response;
  try {
    response = await fetch(`${baseUrl}/export/markdown`, {
      method: "GET",
      credentials: "include",
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "No se ha podido conectar.");
  }
  if (!response.ok) await failFrom(response);
  return {
    blob: await response.blob(),
    filename: parseFilename(response.headers.get("Content-Disposition")),
  };
}