import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import App from "../src/App";
import { createInitialState, gameReducer, playRound } from "../src/rules";
import { loadState } from "../src/storage";

function savedMatch() {
  const start = gameReducer(createInitialState("Эрдэни"), {
    type: "opponent",
    id: 4,
  });
  return playRound(start, "rock", "scissors", "first");
}

function serveCard(detail: () => Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      if (url.endsWith("/type/fire"))
        return Promise.resolve(Response.json({ name: "fire", pokemon: [] }));
      if (url.endsWith("/pokemon/4")) return Promise.resolve(detail());
      throw new Error(`Неожиданный запрос ${url}`);
    }),
  );
}

it("обновляет имя и картинку выбранного соперника по сохранённому ID", async () => {
  let name = "ember";
  serveCard(() =>
    Response.json({
      id: 4,
      name,
      sprites: { front_default: `https://example.test/${name}.png` },
    }),
  );
  render(<App initialState={savedMatch()} />);
  const score = within(screen.getByRole("group", { name: "Очки соперника" }));
  expect(await score.findByText("Ember")).toBeVisible();
  expect(score.getByRole("img", { name: "Ember" })).toHaveAttribute(
    "src",
    "https://example.test/ember.png",
  );
  expect(
    within(screen.getByRole("region", { name: "История раундов" })).getByText(
      /Ember/,
    ),
  ).toBeVisible();

  name = "spark";
  fireEvent.focus(window);
  expect(await score.findByText("Spark")).toBeVisible();
  expect(score.getByRole("img", { name: "Spark" })).toHaveAttribute(
    "src",
    "https://example.test/spark.png",
  );
  expect(screen.getByRole("group", { name: "Очки игрока" })).toHaveTextContent(
    "1",
  );
});

it("после 404 сохраняет ход, счёт и возможность продолжить", async () => {
  const user = userEvent.setup();
  serveCard(() => new Response(null, { status: 404 }));
  render(<App initialState={savedMatch()} />);
  expect(await screen.findByText(/Соперник больше недоступен/)).toBeVisible();
  expect(screen.getByRole("group", { name: "Очки игрока" })).toHaveTextContent(
    "1",
  );
  expect(
    screen.getByRole("group", { name: "Очки соперника" }),
  ).toHaveTextContent("Компьютер");
  vi.spyOn(Math, "random").mockReturnValue(0);
  await user.click(screen.getByRole("button", { name: /Камень/ }));
  expect(loadState()).toMatchObject({
    opponentId: 4,
    round: 2,
    playerScore: 1,
    computerScore: 0,
  });
});

it("после временной ошибки карточка повторно загружается по тому же ID", async () => {
  const user = userEvent.setup();
  let attempt = 0;
  serveCard(() =>
    ++attempt === 1
      ? new Response(null, { status: 503 })
      : Response.json({
          id: 4,
          name: "charmander",
          sprites: { front_default: null },
        }),
  );
  render(<App initialState={savedMatch()} />);
  await user.click(
    await screen.findByRole("button", { name: "Повторить загрузку карточки" }),
  );
  expect(
    await within(
      screen.getByRole("group", { name: "Очки соперника" }),
    ).findByText("Charmander"),
  ).toBeVisible();
});

it("понимает старое сохранение и восстанавливает матч при испорченном ID", () => {
  const game = playRound(
    createInitialState("Эрдэни"),
    "rock",
    "scissors",
    "old-round",
  );
  for (const state of [game, { ...game, opponentId: "bad" }]) {
    localStorage.setItem(
      "rps-game:v2:save",
      JSON.stringify({ version: 2, state }),
    );
    expect(loadState()).toEqual(game);
  }
});

it.each([
  ["старое сохранение", undefined, ["water"]],
  ["сохранение с двумя типами соперника", "water", ["fire", "water"]],
  ["партнёр изменил тип соперника", "fire", ["water"]],
] as const)(
  "восстанавливает фильтр воды: %s",
  async (_, savedType, currentTypes) => {
    const game = { ...savedMatch(), opponentId: 7, opponentType: savedType };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/pokemon/7"))
          return Response.json({
            id: 7,
            name: "squirtle",
            sprites: { front_default: null },
            types: currentTypes.map((name) => ({ type: { name } })),
          });
        const name = url.split("/").pop();
        return Response.json({ name, pokemon: [] });
      }),
    );
    render(<App initialState={game} />);
    const catalog = within(
      screen.getByRole("region", { name: "Выбор соперника" }),
    );
    await catalog.findByRole("option", { name: "Squirtle" });
    expect(catalog.getByRole("button", { name: "Вода" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(catalog.getByRole("combobox")).toHaveDisplayValue("Squirtle");
  },
);

it("фиксирует соперника на матч и разрешает выбор после сброса", () => {
  const game = savedMatch();
  expect(gameReducer(game, { type: "opponent", id: 7 })).toBe(game);
  const next = gameReducer(game, { type: "reset" });
  expect(next).toEqual(createInitialState("Эрдэни"));
  expect(gameReducer(next, { type: "opponent", id: 7 }).opponentId).toBe(7);
});

it("показывает только карточку последнего выбранного соперника", async () => {
  const user = userEvent.setup();
  let finishFirst!: (response: Response) => void;
  const first = new Promise<Response>((resolve) => {
    finishFirst = resolve;
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.endsWith("/type/fire"))
        return Response.json({
          name: "fire",
          pokemon: [
            {
              pokemon: {
                name: "charmander",
                url: "https://example.test/pokemon/4/",
              },
            },
            {
              pokemon: {
                name: "charmeleon",
                url: "https://example.test/pokemon/5/",
              },
            },
          ],
        });
      if (url.endsWith("/pokemon/4")) return first;
      if (url.endsWith("/pokemon/5"))
        return Response.json({
          id: 5,
          name: "charmeleon",
          sprites: { front_default: null },
        });
      throw new Error("Неожиданный запрос");
    }),
  );
  render(<App initialState={createInitialState()} />);
  const list = await screen.findByRole("combobox", { name: "Соперник" });
  await user.selectOptions(list, "4");
  await user.selectOptions(list, "5");
  const rival = within(screen.getByRole("group", { name: "Очки соперника" }));
  await rival.findByText("Charmeleon");
  await act(async () =>
    finishFirst(
      Response.json({
        id: 4,
        name: "charmander",
        sprites: { front_default: null },
      }),
    ),
  );
  expect(rival.getByText("Charmeleon")).toBeVisible();
  expect(rival.queryByText("Charmander")).toBeNull();
});

it("не использует карточку с чужим ID", async () => {
  serveCard(() =>
    Response.json({ id: 99, name: "other", sprites: { front_default: null } }),
  );
  render(<App initialState={savedMatch()} />);
  expect(
    await screen.findByText(/Не удалось загрузить карточку/),
  ).toHaveTextContent("неизвестном формате");
  expect(
    screen.getByRole("group", { name: "Очки соперника" }),
  ).toHaveTextContent("Компьютер");
});

it("при сбое обновления сохраняет имя в матче и истории, после 404 убирает его", async () => {
  let status = 200;
  serveCard(() =>
    status === 200
      ? Response.json({
          id: 4,
          name: "charmander",
          sprites: { front_default: null },
        })
      : new Response(null, { status }),
  );
  render(<App initialState={savedMatch()} />);
  const score = screen.getByRole("group", { name: "Очки соперника" });
  const history = screen.getByRole("region", { name: "История раундов" });
  await within(score).findByText("Charmander");
  status = 503;
  fireEvent.focus(window);
  const retry = await screen.findByRole("button", {
    name: "Повторить загрузку карточки",
  });
  expect(score).toHaveTextContent("Charmander");
  expect(history).toHaveTextContent("Charmander");
  expect(screen.getByRole("combobox")).toHaveDisplayValue("Charmander");
  status = 404;
  fireEvent.click(retry);
  await screen.findByText(/Соперник больше недоступен/);
  expect(score).toHaveTextContent("Компьютер");
  expect(history).not.toHaveTextContent("Charmander");
});
