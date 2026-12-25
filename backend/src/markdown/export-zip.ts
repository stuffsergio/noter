import { ZipArchive } from "archiver";
import { PassThrough } from "node:stream";
import { buffer as streamBuffer } from "node:stream/consumers";

export type ZipEntry = { path: string; content: string };

export async function zipEntries(entries: ZipEntry[]) {
  const sink = new PassThrough();
  const archive = new ZipArchive({ zlib: { level: 9 } });
  archive.on("error", (error) => sink.destroy(error));
  archive.pipe(sink);
  for (const entry of entries) archive.append(entry.content, { name: entry.path });
  void archive.finalize();
  return streamBuffer(sink);
}