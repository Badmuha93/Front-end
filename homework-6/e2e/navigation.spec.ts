import { expect, test } from "./fixtures";

test("Назад возвращает водный фильтр, Вперёд открывает ту же карточку", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Соперники", exact: true }).click();
  const water = page.getByRole("button", { name: "Вода" });
  await water.click();
  await expect(page).toHaveURL(/\/opponents\?type=water$/);
  await page.getByRole("link", { name: "Squirtle" }).click();
  const card = page.getByRole("heading", { name: "Squirtle" });
  await expect(card).toBeVisible();
  await page.goBack();
  await expect(water).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: "Squirtle" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Charmander" })).toHaveCount(0);
  await page.goForward();
  await expect(card).toBeVisible();
});

test("прямая ссылка открывает Чармандера в чистой сессии и после F5", async ({
  page,
}) => {
  await page.goto("./#/opponents/4");
  const card = page.getByRole("heading", { name: "Charmander" });
  await expect(card).toBeVisible();
  await page.reload();
  await expect(card).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Соперники", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});

test("по прямой ссылке можно повторить запрос карточки после сбоя", async ({
  page,
}) => {
  await page.route("**/pokemon/4", (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.goto("./#/opponents/4");
  await expect(page.getByRole("alert")).toContainText("503");
  await page.getByRole("button", { name: "Повторить" }).click();
  await expect(page.getByRole("heading", { name: "Charmander" })).toBeVisible();
  await expect(page).toHaveURL(/\/opponents\/4$/);
});

test("удалённый соперник и неизвестный раздел ведут обратно в игру", async ({
  page,
}) => {
  await page.goto("./#/opponents/999");
  await expect(
    page.getByRole("heading", { name: "Соперник не найден" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "К списку соперников" }).click();
  await expect(page.getByRole("link", { name: "Charmander" })).toBeVisible();
  await page.goto("./#/missing");
  await expect(
    page.getByRole("heading", { name: "Страница не найдена" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "К игре" }).click();
  await expect(page.getByRole("button", { name: /Камень/ })).toBeEnabled();
});

test("новая вкладка открывает выбранного соперника и оставляет список на месте", async ({
  page,
  context,
}) => {
  await page.goto("./#/opponents?type=water");
  const popup = context.waitForEvent("page");
  await page
    .getByRole("link", { name: "Squirtle" })
    .click({ button: "middle" });
  const tab = await popup;
  await expect(tab.getByRole("heading", { name: "Squirtle" })).toBeVisible();
  await expect(page).toHaveURL(/\/opponents\?type=water$/);
  await expect(page.getByRole("button", { name: "Вода" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("верхнее меню возвращает к матчу и выбранному типу соперников", async ({
  page,
}) => {
  await page.goto("./");
  const name = page.getByRole("textbox", { name: "Имя игрока" });
  await name.fill("Аня");
  await page
    .getByRole("combobox", { name: "Соперник" })
    .selectOption({ label: "Charmander" });
  const rival = page.getByRole("group", { name: "Очки соперника" });
  await expect(rival).toContainText("Charmander");
  await page.getByRole("button", { name: /Камень/ }).click();

  const catalog = page
    .getByRole("navigation")
    .getByRole("link", { name: "Соперники" });
  await catalog.click();
  const water = page.getByRole("button", { name: "Вода" });
  await water.click();
  await page.getByRole("link", { name: "Squirtle", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Squirtle" })).toBeVisible();

  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Игра" })
    .click();
  await expect(name).toHaveValue("Аня");
  await expect(rival).toContainText("Charmander");
  await expect(
    page.getByRole("region", { name: "История раундов" }).getByRole("listitem"),
  ).toHaveCount(1);
  await catalog.click();
  await expect(water).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("link", { name: "Squirtle", exact: true }),
  ).toBeVisible();
});

test("ссылка с другим типом сохраняет выбор получателя до первого раунда", async ({
  page,
}) => {
  await page.goto("./");
  const selection = page.getByRole("combobox", { name: "Соперник" });
  const rival = page.getByRole("group", { name: "Очки соперника" });
  await selection.selectOption({ label: "Charmander" });
  await expect(rival).toContainText("Charmander");

  await page.goto("./#/?type=water");
  await expect(page.getByRole("button", { name: "Вода" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("option", { name: "Squirtle" })).toBeAttached();
  await expect(rival).toContainText("Charmander");
  await expect(selection).toHaveValue("4");
  await selection.selectOption({ label: "Squirtle" });
  await expect(rival).toContainText("Squirtle");
});

test("неизвестный тип в ссылке можно сбросить и открыть рабочий каталог", async ({
  page,
}) => {
  await page.goto("./#/opponents?type=missing");
  await expect(
    page.getByRole("heading", { name: "Неизвестный тип соперника" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Сбросить фильтр" }).click();
  await expect(page).toHaveURL(/\/opponents$/);
  await expect(
    page.getByRole("link", { name: "Charmander", exact: true }),
  ).toBeVisible();
});

test("смена имени во второй вкладке сохраняет раунд из первой", async ({
  page,
  context,
}) => {
  await page.goto("./");
  const other = await context.newPage();
  await other.goto("./#/opponents/4");
  await expect(
    other.getByRole("heading", { name: "Charmander" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Камень/ }).click();
  await other.getByRole("link", { name: "Игра", exact: true }).click();
  await other.getByRole("textbox", { name: "Имя игрока" }).fill("Ира");
  const name = page.getByRole("textbox", { name: "Имя игрока" });
  await expect(name).toHaveValue("Ира");
  await page.reload();
  await expect(name).toHaveValue("Ира");
  await expect(page.getByText(/Раунд 1:/)).toBeVisible();
});

test("при 404 в списке и на табло показан компьютер", async ({ page }) => {
  await page.route("**/pokemon/4", (route) => route.fulfill({ status: 404 }));
  await page.goto("./");
  const picker = page.getByRole("combobox");
  await picker.selectOption({ label: "Charmander" });
  await expect(page.getByText(/Соперник больше недоступен/)).toBeVisible();
  await expect(picker).toHaveValue("");
  await expect(picker.locator("option:checked")).toHaveText("Компьютер");
  await expect(
    page.getByRole("group", { name: "Очки соперника" }),
  ).toContainText("Компьютер");
  await picker.selectOption({ label: "Charmeleon" });
  await expect(
    page.getByRole("group", { name: "Очки соперника" }),
  ).toContainText("Charmeleon");
});

test("при возврате фокуса карточка остаётся видимой до ответа", async ({
  page,
}) => {
  await page.goto("./#/opponents/4");
  const title = page.getByRole("heading", { name: "Charmander" });
  await expect(title).toBeVisible();
  const request = page.waitForEvent("request", (r) =>
    r.url().endsWith("/pokemon/4"),
  );
  await page.route("**/pokemon/4", async (route) => {
    await expect(title).toBeVisible({ timeout: 1000 });
    await route.fulfill({ status: 404 });
  });
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await request;
  await expect(
    page.getByRole("heading", { name: "Соперник не найден" }),
  ).toBeVisible();
});

test("после F5 в карточке верхнее меню возвращает к водным соперникам", async ({
  page,
}) => {
  await page.goto("./#/opponents?type=water");
  await page.getByRole("link", { name: "Squirtle" }).click();
  const title = page.getByRole("heading", { name: "Squirtle" });
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();
  await page.getByRole("link", { name: "Соперники", exact: true }).click();
  await expect(page).toHaveURL(/\/opponents\?type=water$/);
  await expect(page.getByRole("link", { name: "Squirtle" })).toBeVisible();
});

test("по прямой ссылке на водного соперника обе ссылки ведут в тот же каталог", async ({
  page,
}) => {
  await page.goto("./#/opponents/7");
  await expect(page.getByRole("heading", { name: "Squirtle" })).toBeVisible();
  for (const name of ["Соперники", "К списку соперников"]) {
    await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute(
      "href",
      /\/opponents\?type=water$/,
    );
  }
});

test("при ошибке фонового обновления карточка остаётся до успешного повтора", async ({
  page,
}) => {
  await page.goto("./#/opponents/4");
  const title = page.getByRole("heading", { name: "Charmander" });
  await expect(title).toBeVisible();
  await page.route("**/pokemon/4", (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByRole("alert")).toContainText("503");
  await expect(title).toBeVisible();
  await page.getByRole("button", { name: "Повторить" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(title).toBeVisible();
});
