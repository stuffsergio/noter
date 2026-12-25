import { TiptapTransformer } from "@hocuspocus/transformer";
import { applyUpdate, Doc } from "yjs";
import { exportExtensions } from "./tiptap-extensions.js";

const transformer = TiptapTransformer.extensions(exportExtensions);

export function isTipTapDocument(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && (value as { type?: string }).type === "doc");
}

function bytesOf(value: Uint8Array | Buffer | null | undefined) {
  if (!value || value.length === 0) return null;
  return value instanceof Uint8Array ? value : new Uint8Array(value);
}

function isEffectivelyEmptyDoc(doc: Record<string, unknown>) {
  const content = (doc as { content?: JsonNode[] }).content;
  if (!content?.length) return true;
  if (content.length !== 1) return false;
  const only = content[0];
  if (only?.type !== "paragraph") return false;
  return !only.content?.length;
}

type JsonNode = { type?: string; content?: JsonNode[] };

export function resolveTipTapJson(
  stored: { content: unknown; yjsState: Uint8Array | Buffer | null },
  override?: unknown,
) {
  if (override !== undefined && isTipTapDocument(override)) return override;
  const state = bytesOf(stored.yjsState);
  if (state) {
    const ydoc = new Doc();
    try {
      applyUpdate(ydoc, state);
      const json = transformer.fromYdoc(ydoc, "default");
      if (isTipTapDocument(json) && !isEffectivelyEmptyDoc(json)) return json;
    } catch {
      // Si el estado Yjs está corrupto, se usa el JSON guardado.
    } finally {
      ydoc.destroy();
    }
  }
  if (isTipTapDocument(stored.content)) return stored.content;
  return { type: "doc", content: [{ type: "paragraph" }] };
}