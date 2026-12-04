import { defineConfig } from "vitest/config";

const testDatabaseUrl = "mysql://noter:noter@127.0.0.1:3306/noter_test";

export default defineConfig({
  test: {
    environment: "node",
    fileParallelism: false,
    maxWorkers: 1,
    globalSetup: ["./tests/global-setup.ts"],
    hookTimeout: 120_000,
    testTimeout: 60_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: testDatabaseUrl,
      FRONTEND_URL: "http://localhost:5173",
      SESSION_TTL_DAYS: "30",
      PORT: "3000",
    },
  },
});
