import { test as base, expect } from "@playwright/test";
import { loadEnv } from "vite";
import { opponents } from "../mock/api";

const api = loadEnv("production", process.cwd()).VITE_API_BASE_URL.replace(
  /\/+$/,
  "",
);

export const test = base.extend({
  context: async ({ context, baseURL }, use) => {
    const origin = new URL(baseURL!).origin;

    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) {
        const image = url.pathname.match(/^\/mock\/(\d+)\.png$/);
        if (image)
          return route.fulfill({ path: `mock/public/mock/${image[1]}.png` });
        return route.continue();
      }
      if (!url.href.startsWith(api + "/")) return route.abort();

      const [resource, value] = url.href.slice(api.length + 1).split("/");
      if (resource === "type") {
        const pokemon = opponents
          .filter((item) => item.type === value)
          .map((item) => ({
            pokemon: { name: item.name, url: `${api}/pokemon/${item.id}` },
          }));
        return route.fulfill({ json: { name: value, pokemon } });
      }

      const item = opponents.find((entry) => entry.id === Number(value));
      if (resource !== "pokemon" || !item)
        return route.fulfill({ status: 404 });
      return route.fulfill({
        json: {
          id: item.id,
          name: item.name,
          types: [{ slot: 1, type: { name: item.type } }],
          sprites: { front_default: `${origin}/mock/${item.id}.png` },
        },
      });
    });
    await use(context);
  },
});

export { expect };
