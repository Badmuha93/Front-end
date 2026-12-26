import { act, fireEvent, render, screen, within } from "@testing-library/react";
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

it("до первого хода смена типа снимает выбор, а после хода сохраняет соперника матча", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("/type/fire")) return list("fire", 4, "charmander");
    if (url.endsWith("/type/water")) return list("water", 7, "squirtle");
    const names: Record<string, string> = {
      "4": "charmander",
      "7": "squirtle",
    };
    const id = url.split("/").pop()!;
    if (!names[id]) throw new Error(`Неожиданный запрос ${url}`);
    return Response.json({
      id: Number(id),
      name: names[id],
      sprites: { front_default: null },
    });
  });
  render(<App initialState={createInitialState()} />);
  const rival = within(screen.getByRole("group", { name: "Очки соперника" }));
  await catalog().findByRole("option", { name: "Charmander" });
  await user.selectOptions(catalog().getByRole("combobox"), "Charmander");
  expect(await rival.findByText("Charmander")).toBeVisible();

  await user.click(catalog().getByRole("button", { name: "Вода" }));
  await catalog().findByRole("option", { name: "Squirtle" });
  expect(catalog().getByRole("combobox")).toHaveDisplayValue(
    "Выбери соперника",
  );
  expect(rival.getByText("Компьютер")).toBeVisible();

  await user.selectOptions(catalog().getByRole("combobox"), "Squirtle");
  expect(await rival.findByText("Squirtle")).toBeVisible();
  await user.click(screen.getByRole("button", { name: /Камень/ }));
  await user.click(catalog().getByRole("button", { name: "Огонь" }));
  expect(catalog().getByRole("combobox")).toBeDisabled();
  expect(catalog().getByRole("combobox")).toHaveDisplayValue("Squirtle");
  expect(rival.getByText("Squirtle")).toBeVisible();
});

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

it("при фоновом обновлении списка фокус остаётся на том же сопернике", async () => {
  window.history.replaceState(null, "", "/opponents?type=water");
  const refresh = pendingResponse();
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(list("water", 7, "squirtle"))
      .mockReturnValueOnce(refresh.promise),
  );
  render(<App initialState={createInitialState()} />);
  const link = await screen.findByRole("link", { name: "Squirtle" });
  link.focus();
  fireEvent.focus(window);
  expect(screen.getByRole("status")).toBeVisible();
  expect(link).toHaveFocus();
  await act(async () => refresh.finish(list("water", 7, "squirtle-new")));
  expect(
    await screen.findByRole("link", { name: "Squirtle-new" }),
  ).toHaveFocus();
});

it("через 12 секунд отменяет запрос и игнорирует запоздавший ответ после повтора", async () => {
  vi.useFakeTimers();
  try {
    const slow = pendingResponse();
    const request = vi
      .fn()
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(list("fire", 4, "charmander"));
    vi.stubGlobal("fetch", request);
    render(<App initialState={createInitialState()} />);
    const signal = request.mock.calls[0][1].signal;
    await act(async () => vi.advanceTimersByTimeAsync(12_000));
    expect(signal.aborted).toBe(true);
    expect(catalog().getByRole("alert")).toHaveTextContent("12 секунд");
    await act(async () => {
      fireEvent.click(catalog().getByRole("button", { name: "Повторить" }));
    });
    await act(async () => slow.finish(list("fire", 5, "charmeleon")));
    expect(catalog().getByRole("option", { name: "Charmander" })).toBeVisible();
    expect(catalog().queryByRole("alert")).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});
