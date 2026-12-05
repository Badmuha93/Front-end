import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import App from "../src/App";
import { createInitialState } from "../src/rules";
import { loadState } from "../src/storage";

it("предупреждает о несохранённом ходе и сохраняет весь матч после восстановления записи", async () => {
  const user = userEvent.setup();
  vi.stubGlobal("fetch", async () =>
    Response.json({ name: "fire", pokemon: [] }),
  );
  vi.spyOn(Math, "random").mockReturnValue(0);
  render(<App initialState={createInitialState()} />);
  const rock = screen.getByRole("button", { name: /Камень/ });
  const header = within(screen.getByRole("banner"));
  await user.click(rock);
  expect(loadState()?.round).toBe(1);

  const write = vi
    .spyOn(Object.getPrototypeOf(localStorage), "setItem")
    .mockImplementation(() => {
      throw new DOMException("Запись запрещена", "SecurityError");
    });
  await user.click(rock);
  expect(screen.getByText(/Раунд 2:/)).toBeVisible();
  expect(header.getByRole("alert")).toHaveTextContent(/не удалось сохранить/i);
  expect(header.queryByText(/сохраняется автоматически/)).toBeNull();
  expect(loadState()?.round).toBe(1);

  write.mockRestore();
  await user.click(rock);
  expect(loadState()?.history.map((entry) => entry.round)).toEqual([3, 2, 1]);
  expect(header.queryByRole("alert")).toBeNull();
  expect(header.getByText(/сохраняется автоматически/)).toBeVisible();
});
