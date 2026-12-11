import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { mockApi } from "./mock/api";

export default defineConfig(({ mode }) => ({
  publicDir: mode === "mock" ? "mock/public" : false,
  plugins: [
    react(),
    ...(mode === "mock" ? [mockApi(process.env.MOCK_SCENARIO)] : []),
  ],
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{js,ts,tsx}"],
    setupFiles: ["./tests/setup.ts"],
  },
}));
