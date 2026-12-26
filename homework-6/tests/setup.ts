import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("localStorage", jsdom.window.localStorage);
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw new Error("Для запроса нужен тестовый ответ");
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.theme;
});
