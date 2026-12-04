import { buildApp } from "./app.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { startSessionCleanup } from "./session.js";

const app = await buildApp();
startSessionCleanup();

const shutdown = async () => {
  await app.close();
  await prisma.$disconnect();
};

process.on("SIGINT", () => {
  void shutdown().then(() => process.exit(0));
});
process.on("SIGTERM", () => {
  void shutdown().then(() => process.exit(0));
});

await app.listen({ port: config.port, host: "0.0.0.0" });
