import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:4179\/)/, (route) =>
    route.abort(),
  );
  await page.addInitScript(() => {
    Math.random = () => 0.1;
  });
  await page.goto("/");
});

test("игрок выбирает соперника, восстанавливает матч и побеждает", async ({
  page,
}) => {
  const catalog = page.getByRole("region", { name: "Выбор соперника" });
  const player = page.getByRole("group", { name: "Очки игрока" });
  const rival = page.getByRole("group", { name: "Очки соперника" });
  const paper = page.getByRole("button", { name: /Бумага/ });
  const history = page.getByRole("region", { name: "История раундов" });
  await page.getByRole("textbox", { name: "Имя игрока" }).fill("Ира");
  await catalog.getByRole("button", { name: "Вода" }).click();
  await catalog.getByRole("combobox").selectOption({ label: "Squirtle" });
  const portrait = rival.getByRole("img", { name: "Squirtle" });
  await expect(portrait).toBeVisible();
  await expect
    .poll(() =>
      portrait.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await paper.click();
  await expect(player).toContainText("1");
  await expect(history.getByRole("listitem")).toHaveCount(1);
  await expect(history.getByRole("listitem")).toContainText("Squirtle");
  await catalog.getByRole("button", { name: "Огонь" }).click();
  await expect(catalog.getByRole("combobox")).toBeDisabled();
  await expect(rival).toContainText("Squirtle");

  await page.reload();
  await expect(page.getByRole("textbox", { name: "Имя игрока" })).toHaveValue(
    "Ира",
  );
  await expect(player).toContainText("1");
  await expect(rival).toContainText("Squirtle");
  await expect(catalog.getByRole("button", { name: "Огонь" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.goto("/");
  await expect(catalog.getByRole("button", { name: "Вода" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(catalog.getByRole("combobox")).toHaveValue("7");
  await expect(
    catalog.getByRole("option", { name: "Squirtle" }),
  ).toBeAttached();
  await paper.click();
  await page.keyboard.press("p");
  await expect(player).toContainText("3");
  await expect(history.getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText(/Победа в матче/)).toBeVisible();
  await expect(paper).toBeDisabled();
  await page.keyboard.press("p");
  await expect(history.getByRole("listitem")).toHaveCount(3);
  const reset = page.getByRole("button", { name: /Новая партия/ });
  await expect(reset).toBeFocused();
  await reset.click();
  await expect(history.getByText("История пуста")).toBeVisible();
  await expect(paper).toBeEnabled();
  await expect(player).toContainText("0");
  await expect(catalog.getByRole("combobox")).toBeEnabled();
});

test("повторно загружает портрет после временной ошибки изображения", async ({
  page,
}) => {
  const rival = page.getByRole("group", { name: "Очки соперника" });
  const portrait = rival.getByRole("img", { name: "Charmander" });
  await page.route(
    "**/mock/*.png",
    (route) =>
      route.fulfill({
        status: 503,
        headers: { "Cache-Control": "no-store" },
        body: "",
      }),
    { times: 1 },
  );
  const failedImage = page.waitForResponse(
    (response) =>
      response.request().resourceType() === "image" &&
      response.status() === 503,
  );
  await page.getByRole("combobox").selectOption({ label: "Charmander" });
  await failedImage;
  await expect(rival).toContainText("Charmander");
  await expect(portrait).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(portrait).toBeVisible();
  await portrait.evaluate((image) => (image as HTMLImageElement).decode());
});

test("ввод имени, клавиатурное удаление и светлая тема переживают обновления", async ({
  page,
}) => {
  const input = page.getByRole("textbox", { name: "Имя игрока" });
  const history = page.getByRole("region", { name: "История раундов" });
  const rival = page.getByRole("group", { name: "Очки соперника" });
  const lightTheme = page.getByRole("button", { name: "Светлая тема" });
  const darkTheme = page.getByRole("button", { name: "Тёмная тема" });
  const color = (element: Element) => getComputedStyle(element).backgroundColor;
  const darkHistory = await history.evaluate(color);
  const darkScore = await rival.evaluate(color);
  await lightTheme.click();
  await expect(darkTheme).toBeVisible();
  await expect.poll(() => history.evaluate(color)).not.toBe(darkHistory);
  await expect.poll(() => rival.evaluate(color)).not.toBe(darkScore);
  await page.getByRole("button", { name: /Бумага/ }).click();
  await input.fill("АБ");
  await input.press("ArrowLeft");
  await input.pressSequentially("pn1");
  await expect(input).toHaveValue("Аpn1Б");
  await expect(input).toBeFocused();
  expect(
    await input.evaluate((node) => (node as HTMLInputElement).selectionStart),
  ).toBe(4);
  await expect(history.getByRole("listitem")).toHaveCount(1);
  await history
    .getByRole("button", { name: "Удалить запись раунда 1" })
    .press("Enter");
  await expect(history.getByRole("heading")).toBeFocused();
  await expect(history.getByText("История пуста")).toBeVisible();
  await page.reload();
  await expect(darkTheme).toBeVisible();
  await darkTheme.click();
  await expect(lightTheme).toBeVisible();
  await expect.poll(() => history.evaluate(color)).toBe(darkHistory);
  await expect(history.getByText("История пуста")).toBeVisible();
  await expect(page.getByRole("group", { name: "Очки игрока" })).toContainText(
    "1",
  );
  await expect(input).toHaveValue("Аpn1Б");
});
