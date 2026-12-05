import type { Plugin } from "vite";

const opponents = [
  { id: 4, name: "charmander", type: "fire" },
  { id: 5, name: "charmeleon", type: "fire" },
  { id: 7, name: "squirtle", type: "water" },
  { id: 8, name: "wartortle", type: "water" },
];

export function mockApi(scenario = "normal"): Plugin {
  let failNextCatalog = scenario === "error";
  return {
    name: "mock-opponents",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/mock-api", (request, response) => {
        const origin = `http://${request.headers.host}`;
        const [, resource, value] = new URL(
          request.url ?? "/",
          origin,
        ).pathname.split("/");
        const delay =
          scenario === "slow" ? (value === "fire" ? 2000 : 400) : 100;

        function send(status: number, body: unknown) {
          response.writeHead(status, {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
          });
          response.end(JSON.stringify(body));
        }

        const timer = setTimeout(() => {
          if (resource === "type") {
            if (failNextCatalog) {
              failNextCatalog = false;
              send(503, { message: "Сервис временно недоступен" });
              return;
            }
            const list = opponents.filter((item) => item.type === value);
            send(200, {
              name: value,
              pokemon: list.map((item) => ({
                pokemon: {
                  name: item.name,
                  url: `${origin}/mock-api/pokemon/${item.id}`,
                },
              })),
            });
            return;
          }
          const item = opponents.find((entry) => entry.id === Number(value));
          if (resource === "pokemon" && item) {
            send(200, {
              id: item.id,
              name: item.name,
              types: [{ slot: 1, type: { name: item.type } }],
              sprites: { front_default: `${origin}/mock/${item.id}.png` },
            });
            return;
          }
          send(404, { message: "Соперник не найден" });
        }, delay);
        response.on("close", () => clearTimeout(timer));
      });
    },
  };
}
