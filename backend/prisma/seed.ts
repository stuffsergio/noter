import "dotenv/config";
import { Prisma, PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/password.js";

const prisma = new PrismaClient();

function paragraph(text: string): Prisma.InputJsonValue {
  return {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text }] }],
  };
}

async function main() {
  const passwordHash = await hashPassword("demo1234");
  const user = await prisma.user.upsert({
    where: { email: "demo@noter.dev" },
    update: { name: "Demo", username: "demo", passwordHash },
    create: {
      name: "Demo",
      username: "demo",
      email: "demo@noter.dev",
      passwordHash,
    },
  });

  const folders = await prisma.folder.count({ where: { userId: user.id } });
  if (folders > 0) {
    console.log("El usuario demo ya tiene carpetas. No se vuelve a crear el árbol.");
    return;
  }

  const trabajo = await prisma.folder.create({
    data: { userId: user.id, name: "Trabajo", parentId: null, position: 0 },
  });
  const personal = await prisma.folder.create({
    data: { userId: user.id, name: "Personal", parentId: null, position: 1 },
  });

  await prisma.document.createMany({
    data: [
      {
        userId: user.id,
        folderId: trabajo.id,
        title: "Ideas",
        position: 0,
        content: paragraph("Ideas para noter"),
      },
      {
        userId: user.id,
        folderId: trabajo.id,
        title: "Reunión",
        position: 1,
        content: paragraph("Notas de la reunión"),
      },
      {
        userId: user.id,
        folderId: personal.id,
        title: "Notas",
        position: 0,
        content: paragraph("Notas personales"),
      },
    ],
  });

  console.log("Seed listo: demo@noter.dev / demo1234 (usuario demo).");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
