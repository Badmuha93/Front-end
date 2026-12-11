import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4179";

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL,
    browserName: "chromium",
  },
  webServer: {
    command:
      "npm run build -- --mode mock --outDir dist-e2e && npm run preview -- --mode mock --outDir dist-e2e --host 127.0.0.1 --port 4179 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
});
