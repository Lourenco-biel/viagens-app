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
  page.getByRole("button", { name: /^Programação \(/ });
const suggestions = (page: Parameters<typeof mockApi>[0]) =>
  page.getByRole("button", { name: /^Sugestões \(/ });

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

test("seleção direta valida datas e funciona em 360 px e por teclado", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await mockApi(page, [dailyTrip]);
  await page.goto(`/viagens/${tripId}`);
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
