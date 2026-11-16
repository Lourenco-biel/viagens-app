import { dayLabel, moveDay, resolveDay, activitiesForDay } from "./itinerary";
import type { Activity } from "../model/activity";

const activity = (
  id: string,
  startTime: string | null,
  overrides: Partial<Activity> = {},
): Activity => ({
  id,
  startTime,
  day: "2028-02-29",
  title: "Passeio",
  location: "",
  estimatedCost: 10,
  createdBy: "owner",
  status: "confirmed",
  votes: 0,
  votedByMe: false,
  version: 1,
  ...overrides,
});

describe("calendário do roteiro", () => {
  it("respeita meses, anos e ano bissexto sem depender do fuso", () => {
    expect(moveDay("2028-02-28", 1)).toBe("2028-02-29");
    expect(moveDay("2028-02-29", 1)).toBe("2028-03-01");
    expect(moveDay("2027-12-31", 1)).toBe("2028-01-01");
    expect(moveDay("2028-01-01", -1)).toBe("2027-12-31");
    expect(dayLabel("2028-02-28", "2028-02-29")).toContain("Dia 2");
    expect(dayLabel("2028-02-28", "2028-02-29")).toContain("terça-feira");
  });
  it("mantém limites inclusivos e recupera seleção inválida", () => {
    for (const day of ["2028-02-28", "2028-02-29", "2028-03-01"])
      expect(resolveDay(day, "2028-02-28", "2028-03-01")).toBe(day);
    for (const day of ["", "invalid", "2028-02-30", "2028-03-02", "2028-02-27"])
      expect(resolveDay(day, "2028-02-28", "2028-03-01")).toBe("2028-02-28");
    expect(resolveDay("2028-03-01", "2028-02-29", "2028-02-29")).toBe("2028-02-29");
  });
  it("alcança períodos longos sem gerar uma lista de dias", () => {
    expect(dayLabel("2000-01-01", "2100-01-01")).toContain("Dia 36526");
  });
});

describe("activitiesForDay", () => {
  it("filtra por dia e estado, ordena horários e preserva a entrada", () => {
    const values = [
      activity("z", null),
      activity("b", "09:00"),
      activity("end", "23:59"),
      activity("a", "09:00"),
      activity("start", "00:00"),
      activity("missing", null),
      activity("other", "08:00", { day: "2028-03-01" }),
      activity("idea", "08:00", { status: "proposed" }),
    ];
    const before = structuredClone(values);
    expect(activitiesForDay(values, "2028-02-29", "program").map((a) => a.id)).toEqual([
      "start",
      "a",
      "b",
      "end",
      "missing",
      "z",
    ]);
    expect(activitiesForDay(values, "2028-02-29", "suggestions").map((a) => a.id)).toEqual([
      "idea",
    ]);
    expect(activitiesForDay(values, "2028-03-02", "program")).toEqual([]);
    expect(values).toEqual(before);
  });
});
