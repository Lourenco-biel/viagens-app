import { test, expect, mockApi, initialTrip, tripId } from "./support/fixtures";
import { user } from "./support/session.mjs";
import type { Activity } from "../src/features/trips/model/activity";

const activity = (
  id: string,
  startTime: string | null,
  overrides: Partial<Activity> = {},
): Activity => ({
  id,
  startTime,
  day: initialTrip.startDate,
  title: `Passeio ${id}`,
  location: "Centro",
  estimatedCost: 10,
  createdBy: user.id,
  status: "confirmed",
  votes: 1,
  votedByMe: true,
  version: 1,
  ...overrides,
});
const dailyTrip = {
  ...initialTrip,
  budgetPerPerson: "100.00",
  activities: [
    activity("late", "14:00"),
    activity("early", "09:00"),
    activity("unknown", null),
    activity("idea", "10:00", { status: "proposed", day: "2026-12-11" }),
  ],
};
const program = (page: Parameters<typeof mockApi>[0]) =>
  page.getByRole("button", { name: /^Programação \(/, includeHidden: true });
const suggestions = (page: Parameters<typeof mockApi>[0]) =>
  page.getByRole("button", { name: /^Sugestões \(/, includeHidden: true });

test("edição equivalente mantém programação, votos, custo e foco", async ({ page }) => {
  const api = await mockApi(page, [dailyTrip]);
  const original = structuredClone(api.trips[0].activities);
  await page.goto(`/viagens/${tripId}`);
  const edit = page
    .locator("article")
    .filter({ hasText: "Passeio early" })
    .getByRole("button", { name: "Editar passeio" });
  await edit.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(program(page)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Dia do roteiro")).toHaveValue("2026-12-10");
  await expect(edit).toBeFocused();
  await expect(page.getByTestId("confirmed-total")).toContainText("30,00");
  expect(api.trips[0].activities).toEqual(original);
});

test("mudança de período preserva dia válido e rascunho; dia inválido volta ao novo início", async ({
  page,
}) => {
  await page.clock.install();
  const api = await mockApi(page, [{ ...initialTrip, activities: [] }]);
  await page.goto(`/viagens/${tripId}`);
  await page.getByLabel("Dia do roteiro").fill("2026-12-11");
  await suggestions(page).click();
  api.trips[0] = { ...api.trips[0], startDate: "2026-12-09" };
  await page.clock.fastForward(30000);
  await expect(page.getByRole("heading", { name: /Sugestões.*Dia 3/ })).toBeVisible();
  await expect(page.getByLabel("Dia do roteiro")).toHaveValue("2026-12-11");
  await page.getByRole("button", { name: "Sugerir passeio" }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("Nome do passeio").fill("Rascunho preservado");
  api.trips[0] = { ...api.trips[0], startDate: "2026-12-12" };
  await page.clock.fastForward(30000);
  await expect(page.getByLabel("Dia do roteiro")).toHaveValue("2026-12-12");
  await expect(suggestions(page)).toHaveAttribute("aria-pressed", "true");
  await expect(modal.getByLabel("Nome do passeio")).toHaveValue("Rascunho preservado");
  await expect(modal.getByLabel("Dia", { exact: true })).toHaveValue("2026-12-11");
  await modal.getByRole("button", { name: "Adicionar sugestão" }).click();
  await expect(modal.getByRole("alert")).toContainText("dentro do período");
  expect(api.trips[0].activities).toEqual([]);
});

test("polling recupera foco de card removido sem roubar foco de outro controle", async ({
  page,
}) => {
  await page.clock.install();
  const api = await mockApi(page, [dailyTrip]);
  await page.goto(`/viagens/${tripId}`);
  const card = page.locator("article").filter({ hasText: "Passeio early" });
  await card.getByRole("button", { name: "Editar passeio" }).focus();
  api.trips[0].activities = api.trips[0].activities.filter((a) => a.id !== "early");
  await page.clock.fastForward(30000);
  await expect(page.getByRole("heading", { name: /Programação.*Dia 1/ })).toBeFocused();
  await page
    .locator("article")
    .filter({ hasText: "Passeio late" })
    .getByRole("button", { name: "Editar passeio" })
    .focus();
  const control = page.getByLabel("Dia do roteiro");
  await control.focus();
  api.trips[0].activities = [];
  await page.clock.fastForward(30000);
  await expect(page.locator("article")).toHaveCount(0);
  await expect(control).toBeFocused();
});

test("perda de acesso oculta roteiro e rascunho, inclusive após falha transitória", async ({
  page,
}) => {
  await page.clock.install();
  await mockApi(page, [dailyTrip]);
  let response = "success";
  let failedReads = 0;
  await page.route("**/api/graphql", async (route) => {
    if (route.request().postDataJSON().operationName !== "Trip" || response === "success")
      return route.fallback();
    if (response === "offline") {
      failedReads++;
      await route.abort();
    } else
      await route.fulfill({
        json: {
          data: null,
          errors: [{ message: "Sem acesso", extensions: { code: "FORBIDDEN" } }],
        },
      });
  });
  await page.goto(`/viagens/${tripId}`);
  await page
    .locator("article")
    .filter({ hasText: "Passeio early" })
    .getByRole("button", { name: "Editar passeio" })
    .click();
  await page.getByRole("dialog").getByLabel("Nome do passeio").fill("Rascunho privado");
  response = "denied";
  await page.clock.fastForward(30000);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Dia do roteiro")).toHaveCount(0);
  response = "offline";
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect.poll(() => failedReads).toBe(1);
  await expect(page.locator("article")).toHaveCount(0);
  await expect(page.getByLabel("Dia do roteiro")).toHaveCount(0);
});

test("criação usa o dia selecionado e confirma sem trocar a visualização", async ({ page }) => {
  await mockApi(page, [dailyTrip]);
  await page.goto(`/viagens/${tripId}`);
  await page.getByLabel("Dia do roteiro", { exact: true }).fill("2026-12-11");
  await page.getByRole("button", { name: "Sugerir passeio" }).click();
  const modal = page.getByRole("dialog", { name: "Sugerir passeio", exact: true });
  await expect(modal.getByLabel("Dia", { exact: true })).toHaveValue("2026-12-11");
  let discardRequests = 0;
  page.on("dialog", async (dialog) => {
    discardRequests++;
    await dialog.accept();
  });
  await modal.getByRole("button", { name: "Cancelar", exact: true }).click();
  expect(discardRequests).toBe(0);
  for (const title of ["Primeiro novo", "Segundo novo"]) {
    await page.getByRole("button", { name: "Sugerir passeio" }).click();
    await modal.getByLabel("Nome do passeio").fill(title);
    await modal.getByLabel("Dia", { exact: true }).fill("2026-12-12");
    await modal.getByRole("button", { name: "Adicionar sugestão" }).click();
    await expect(modal).toHaveCount(0);
  }
  await expect(page.getByLabel("Dia do roteiro", { exact: true })).toHaveValue("2026-12-12");
  await expect(suggestions(page)).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("article")).toHaveCount(2);
  const card = page.locator("article").filter({ hasText: "Primeiro novo" });
  await card.getByRole("button", { name: "Votar", exact: true }).click();
  await card.getByRole("button", { name: "Retirar voto", exact: true }).click();
  await card.getByRole("button", { name: "Confirmar passeio", exact: true }).click();
  await expect(card).toHaveCount(0);
  await expect(suggestions(page)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: /Sugestões.*Dia 3/ })).toBeFocused();
  await expect(program(page)).toHaveText("Programação (1)");
  await program(page).click();
  await card.getByRole("button", { name: "Reabrir votação" }).click();
  await expect(card).toHaveCount(0);
  await expect(program(page)).toHaveAttribute("aria-pressed", "true");
  await suggestions(page).click();
  await card.getByRole("button", { name: "Remover passeio" }).click();
  await card.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(card).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Sugestões.*Dia 3/ })).toBeFocused();
  await page.reload();
  await page.getByLabel("Dia do roteiro", { exact: true }).fill("2026-12-12");
  await suggestions(page).click();
  await expect(page.locator("article h4")).toHaveText(["Segundo novo"]);
});

test("falha ao sugerir mantém rascunho, data e visualização até nova tentativa", async ({
  page,
}) => {
  await mockApi(page, [dailyTrip]);
  let fail = true;
  await page.route("**/api/graphql", async (route) => {
    if (fail && route.request().postDataJSON().operationName === "AddActivity") {
      fail = false;
      await route.abort();
    } else await route.fallback();
  });
  await page.goto(`/viagens/${tripId}`);
  await page.getByLabel("Dia do roteiro", { exact: true }).fill("2026-12-11");
  await page.getByRole("button", { name: "Sugerir passeio" }).click();
  const modal = page.getByRole("dialog", { name: "Sugerir passeio", exact: true });
  await modal.getByLabel("Nome do passeio").fill("Passeio após falha");
  await modal.getByLabel("Dia", { exact: true }).fill("2026-12-12");
  await modal.getByRole("button", { name: "Adicionar sugestão" }).click();
  await expect(modal.getByRole("alert")).toBeVisible();
  await expect(modal.getByLabel("Nome do passeio")).toHaveValue("Passeio após falha");
  await expect(page.getByLabel("Dia do roteiro", { exact: true })).toHaveValue("2026-12-11");
  await expect(program(page)).toHaveAttribute("aria-pressed", "true");
  await modal.getByRole("button", { name: "Adicionar sugestão" }).click();
  await expect(modal).toHaveCount(0);
  await expect(page.getByLabel("Dia do roteiro", { exact: true })).toHaveValue("2026-12-12");
  await expect(suggestions(page)).toHaveAttribute("aria-pressed", "true");
});

test("consulta dias, ordena horários e mantém orçamento global sem novas consultas", async ({
  page,
}) => {
  await page.clock.install();
  await mockApi(page, [dailyTrip]);
  await page.goto(`/viagens/${tripId}`);
  await expect(page.getByLabel("Dia do roteiro", { exact: true })).toHaveValue("2026-12-10");
  await expect(page.locator("article h4")).toHaveText([
    "Passeio early",
    "Passeio late",
    "Passeio unknown",
  ]);
  await expect(program(page)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Dia anterior", exact: true })).toBeDisabled();
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/graphql")) requests++;
  });
  await page.getByRole("button", { name: "Próximo dia", exact: true }).click();
  await expect(page.getByText("Nenhum passeio confirmado neste dia")).toBeVisible();
  await expect(suggestions(page)).toHaveText("Sugestões (1)");
  await suggestions(page).click();
  await expect(page.locator("article h4")).toHaveText(["Passeio idea"]);
  await page.getByRole("button", { name: "Próximo dia", exact: true }).click();
  await expect(page.getByText("Nenhuma sugestão neste dia")).toBeVisible();
  await expect(page.getByRole("button", { name: "Próximo dia", exact: true })).toBeDisabled();
  await expect(page.getByTestId("confirmed-total")).toContainText("30,00");
  expect(requests).toBe(0);
  await page.reload();
  await expect(program(page)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Dia do roteiro", { exact: true })).toHaveValue("2026-12-10");
});

test("seleção direta valida datas e funciona em 360 px e por teclado", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await mockApi(page, [dailyTrip]);
  await page.goto(`/viagens/${tripId}`);
  const controls = page.getByRole("region", { name: "Roteiro", exact: true }).getByRole("button");
  await expect(controls.first()).toBeVisible();
  for (const control of await controls.all()) {
    expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({ path: testInfo.outputPath("roteiro-360.png"), fullPage: true });
  const day = page.getByLabel("Dia do roteiro", { exact: true });
  await day.fill("2026-12-12");
  await day.press("Tab");
  await expect(page.getByRole("heading", { name: /Programação.*Dia 3/ })).toBeVisible();
  await day.fill("2026-12-15");
  await suggestions(page).focus();
  await expect(day).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("heading", { name: /Programação.*Dia 3/ })).toBeVisible();
  await suggestions(page).focus();
  await page.keyboard.press("Enter");
  await expect(suggestions(page)).toBeFocused();
  await expect(suggestions(page)).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("trocar de viagem reinicia dia e visualização", async ({ page }) => {
  const anotherId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
  await mockApi(page, [dailyTrip, { ...initialTrip, id: anotherId, name: "Outra viagem" }]);
  await page.goto(`/viagens/${tripId}`);
  await page.getByLabel("Dia do roteiro", { exact: true }).fill("2026-12-11");
  await suggestions(page).click();
  await page.goto("/viagens");
  await page.getByRole("link", { name: /Outra viagem/ }).click();
  await expect(page.getByLabel("Dia do roteiro", { exact: true })).toHaveValue("2026-12-10");
  await expect(program(page)).toHaveAttribute("aria-pressed", "true");
});

test("viagem de um dia e intervalo longo mantêm todos os dias alcançáveis", async ({ page }) => {
  await mockApi(page, [{ ...initialTrip, endDate: initialTrip.startDate }]);
  await page.goto(`/viagens/${tripId}`);
  await expect(page.getByRole("button", { name: "Dia anterior", exact: true })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Próximo dia", exact: true })).toBeDisabled();
  await mockApi(page, [{ ...initialTrip, startDate: "2000-01-01", endDate: "2100-01-01" }]);
  await page.reload();
  await page.getByLabel("Dia do roteiro", { exact: true }).fill("2100-01-01");
  await expect(page.getByRole("heading", { name: /Programação.*Dia 36526/ })).toBeVisible();
  expect(await page.locator("button").count()).toBeLessThan(40);
});

for (const timezoneId of ["America/Sao_Paulo", "Pacific/Auckland"]) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId });
    test("datas e horários locais não mudam com o fuso", async ({ page }) => {
      await mockApi(page, [
        { ...dailyTrip, activities: [activity("midnight", "00:00"), activity("end", "23:59")] },
      ]);
      await page.goto(`/viagens/${tripId}`);
      await expect(
        page.getByRole("heading", { name: /Programação.*Dia 1.*10.*2026/ }),
      ).toBeVisible();
      await expect(page.locator("article").first()).toContainText("00:00");
      await expect(page.locator("article").last()).toContainText("23:59");
    });
  });
}
