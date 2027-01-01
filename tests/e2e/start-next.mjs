import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const nextCli = fileURLToPath(new URL("../../node_modules/next/dist/bin/next", import.meta.url));
const child = spawn(
  process.execPath,
  [nextCli, "dev", "--hostname", "127.0.0.1", "--port", "3100"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      API_URL: "http://127.0.0.1:8123",
      BETTER_AUTH_URL: "http://127.0.0.1:3100",
      BETTER_AUTH_SECRET: "bechedaw-playwright-only-secret-not-for-deployment",
      JWT_AUDIENCE: "bechedaw-api",
      MONGODB_URI: "mongodb://127.0.0.1:27017",
      DB_NAME: "bechedaw_playwright",
      BECHEDAW_E2E: "1",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
    },
  },
);

const stop = () => child.kill("SIGTERM");
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
child.on("exit", (code, signal) => {
  process.exitCode = signal ? 1 : code ?? 1;
});
