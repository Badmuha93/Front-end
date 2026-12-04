import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import App from "../src/App";
import { createInitialState } from "../src/rules";

function catalog() {
  return within(screen.getByRole("region", { name: "Выбор соперника" }));
}

function list(type: string, id: number, name: string) {
  return Response.json({
    name: type,
    pokemon: [
      { pokemon: { name, url: `https://example.test/pokemon/${id}/` } },
    ],
  });
}

function pendingResponse() {
  let finish!: (value: Response) => void;
  const promise = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  return { promise, finish };
}

it("показывает загрузку, затем полученный список", async () => {
  const pending = pendingResponse();
  vi.stubGlobal(
    "fetch",
    vi.fn(() => pending.promise),
  );
  render(<App initialState={createInitialState()} />);
  expect(catalog().getByRole("status")).toHaveTextContent(
    "Загружаем соперников",
  );
  pending.finish(list("fire", 4, "charmander"));
  expect(
    await catalog().findByRole("option", { name: "Charmander" }),
  ).toBeVisible();
  expect(catalog().queryByRole("status")).toBeNull();
});

it("после HTTP 503 позволяет повторить запрос выбранного типа", async () => {
  const user = userEvent.setup();
  const request = vi
    .fn()
    .mockResolvedValueOnce(list("fire", 4, "charmander"))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(list("water", 7, "squirtle"));
  vi.stubGlobal("fetch", request);
  render(<App initialState={createInitialState()} />);
  await catalog().findByRole("option", { name: "Charmander" });
  await user.click(catalog().getByRole("button", { name: "Вода" }));
  expect(await catalog().findByRole("alert")).toHaveTextContent("503");
  await user.click(catalog().getByRole("button", { name: "Повторить" }));
  expect(
    await catalog().findByRole("option", { name: "Squirtle" }),
  ).toBeVisible();
  expect(
    request.mock.calls.map(([url]) =>
      new URL(url, "http://localhost").pathname.split("/").pop(),
    ),
  ).toEqual(["fire", "water", "water"]);
});

it.each(["network", "json", "fields"])(
  "показывает ошибку загрузки при проблеме %s",
  async (problem) => {
    const request = vi.fn();
    if (problem === "network")
      request.mockRejectedValue(new TypeError("Failed to fetch"));
    else if (problem === "json")
      request.mockResolvedValue(new Response("{broken"));
    else
      request.mockResolvedValue(
        Response.json({
          name: "fire",
          pokemon: [{ pokemon: { name: "new" } }],
        }),
      );
    vi.stubGlobal("fetch", request);
    render(<App initialState={createInitialState()} />);
    expect(await catalog().findByRole("alert")).toHaveTextContent(
      "Не удалось загрузить",
    );
    expect(catalog().getByRole("button", { name: "Повторить" })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Камень/ })).toBeEnabled();
  },
);

it("различает пустую выдачу и ошибку", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ name: "fire", pokemon: [] })),
  );
  render(<App initialState={createInitialState()} />);
  expect(await catalog().findByText("Соперников не найдено.")).toBeVisible();
  expect(catalog().queryByRole("alert")).toBeNull();
});

it("запоздавший огонь не заменяет воду", async () => {
  const user = userEvent.setup();
  const fire = pendingResponse();
  const water = pendingResponse();
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      url.endsWith("/water") ? water.promise : fire.promise,
    ),
  );
  render(<App initialState={createInitialState()} />);
  await user.click(catalog().getByRole("button", { name: "Вода" }));
  water.finish(list("water", 7, "squirtle"));
  await catalog().findByRole("option", { name: "Squirtle" });
  await act(async () => fire.finish(list("fire", 4, "charmander")));
  expect(catalog().getByRole("button", { name: "Вода" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(catalog().getByRole("option", { name: "Squirtle" })).toBeVisible();
  expect(catalog().queryByRole("option", { name: "Charmander" })).toBeNull();
});

it("при возврате к огню ждёт свежий ответ и убирает прошлые варианты", async () => {
  const user = userEvent.setup();
  const water = pendingResponse();
  const fireAgain = pendingResponse();
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(list("fire", 4, "charmander"))
      .mockReturnValueOnce(water.promise)
      .mockReturnValueOnce(fireAgain.promise),
  );
  render(<App initialState={createInitialState()} />);
  await catalog().findByRole("option", { name: "Charmander" });
  await user.click(catalog().getByRole("button", { name: "Вода" }));
  await user.click(catalog().getByRole("button", { name: "Огонь" }));
  await act(async () => water.finish(list("water", 7, "squirtle")));
  expect(catalog().getByRole("status")).toHaveTextContent("Загружаем");
  expect(catalog().queryByRole("combobox")).toBeNull();
  fireAgain.finish(Response.json({ name: "fire", pokemon: [] }));
  expect(await catalog().findByText("Соперников не найдено.")).toBeVisible();
});

it("сразу убирает старый список, пока грузится новый", async () => {
  const user = userEvent.setup();
  const water = pendingResponse();
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      url.endsWith("/water")
        ? water.promise
        : Promise.resolve(list("fire", 4, "charmander")),
    ),
  );
  render(<App initialState={createInitialState()} />);
  await catalog().findByRole("option", { name: "Charmander" });
  await user.click(catalog().getByRole("button", { name: "Вода" }));
  expect(catalog().queryByRole("option", { name: "Charmander" })).toBeNull();
  expect(catalog().getByRole("status")).toHaveTextContent(
    "Загружаем соперников",
  );
  water.finish(list("water", 7, "squirtle"));
  await catalog().findByRole("option", { name: "Squirtle" });
});
