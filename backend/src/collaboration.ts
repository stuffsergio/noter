import { Server } from "@hocuspocus/server";
import { applyUpdate, encodeStateAsUpdate } from "yjs";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { hashToken, SESSION_COOKIE } from "./session.js";

const COLLAB_PORT = Number(process.env.COLLAB_PORT ?? 1234);

let collabServer: Server | null = null;

/** Persiste de inmediato el Yjs en memoria del servidor (exportación y similares). */
export function flushCollaborationDocument(documentId: string) {
  if (!collabServer || !UUID.test(documentId)) return;
  collabServer.hocuspocus.flushPendingStores();
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function readCookie(header: string | null, name: string) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    if (key !== name) continue;
    return decodeURIComponent(part.slice(separator + 1).trim());
  }
  return null;
}

function isLocalDevOrigin(origin: string) {
  if (config.nodeEnv === "production") return false;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  const host = url.hostname;
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") return true;
  return /^(10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})$/.test(
    host,
  );
}

export async function authorizeDocumentSocket(
  cookieHeader: string | null,
  origin: string | null,
  documentId: string,
) {
  if (!UUID.test(documentId)) return null;
  if (origin && origin !== config.frontendOrigin && !isLocalDevOrigin(origin)) return null;

  const token = readCookie(cookieHeader, SESSION_COOKIE);
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;

  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: { id: true, userId: true },
  });
  if (!document) return null;
  let role: "owner" | "editor" | "viewer" = "owner";
  if (document.userId !== session.user.id) {
    const member = await prisma.documentMember.findUnique({
      where: { documentId_userId: { documentId, userId: session.user.id } },
      select: { role: true },
    });
    if (!member) return null;
    role = member.role === "viewer" ? "viewer" : "editor";
  }

  return { id: session.user.id, name: session.user.name, role };
}

export function startCollaboration() {
  const server = new Server({
    port: COLLAB_PORT,
    address: "0.0.0.0",
    stopOnSignals: false,
    debounce: 1500,
    quiet: true,
    async onAuthenticate({ documentName, requestHeaders, connectionConfig }) {
      const user = await authorizeDocumentSocket(
        requestHeaders.get("cookie"),
        requestHeaders.get("origin"),
        documentName,
      );
      if (!user) throw new Error("No autorizado");
      connectionConfig.readOnly = user.role === "viewer";
      return { userId: user.id, name: user.name, role: user.role };
    },
    async onLoadDocument({ document, documentName }) {
      const rows = await prisma.$queryRaw<Array<{ yjs_state: Buffer | null }>>`
        SELECT yjs_state FROM documents WHERE id = ${documentName}
      `;
      const state = rows[0]?.yjs_state;
      if (state && state.length > 0) applyUpdate(document, new Uint8Array(state));
    },
    async onStoreDocument({ document, documentName }) {
      const yjsState = Buffer.from(encodeStateAsUpdate(document));
      await prisma.$executeRaw`
        UPDATE documents SET yjs_state = ${yjsState} WHERE id = ${documentName}
      `;
    },
  });

  collabServer = server;
  void server.listen();
  return server;
}
