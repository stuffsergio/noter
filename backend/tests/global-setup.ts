import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const host = "127.0.0.1";
const port = 3306;
const testDatabaseUrl = `mysql://noter:noter@${host}:${port}/noter_test`;

async function connectRoot() {
  return mysql.createConnection({
    host,
    port,
    user: "root",
    password: "noter",
    connectTimeout: 2000,
    allowPublicKeyRetrieval: true,
  });
}

async function testDatabaseIsReady() {
  try {
    const connection = await mysql.createConnection({
      host,
      port,
      user: "noter",
      password: "noter",
      database: "noter_test",
      connectTimeout: 2000,
      allowPublicKeyRetrieval: true,
    });
    await connection.query("SELECT 1");
    await connection.end();
    return true;
  } catch {
    return false;
  }
}

async function waitForMysql() {
  const started = Date.now();
  while (Date.now() - started < 120_000) {
    if (await testDatabaseIsReady()) return;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error("MySQL no acepta conexiones en 127.0.0.1:3306.");
}

export default async function setup() {
  if (!(await testDatabaseIsReady())) {
    execSync("docker compose up -d", { cwd: root, stdio: "inherit" });
    await waitForMysql();
  }

  if (!(await testDatabaseIsReady())) {
    const connection = await connectRoot();
    await connection.query(
      "CREATE DATABASE IF NOT EXISTS noter CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
    );
    await connection.query(
      "CREATE DATABASE IF NOT EXISTS noter_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci",
    );
    await connection.query("CREATE USER IF NOT EXISTS 'noter'@'%' IDENTIFIED BY 'noter'");
    await connection.query("GRANT ALL PRIVILEGES ON noter.* TO 'noter'@'%'");
    await connection.query("GRANT ALL PRIVILEGES ON noter_test.* TO 'noter'@'%'");
    await connection.query("FLUSH PRIVILEGES");
    await connection.end();
  }

  execSync("npx prisma migrate deploy", {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
  });
}
