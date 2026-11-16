import { z } from "zod";
import type { Activity } from "../model/activity";

export type ItineraryView = "program" | "suggestions";
const dateSchema = z.iso.date();
const formatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  weekday: "long",
  timeZone: "UTC",
});

export function resolveDay(day: string, start: string, end: string): string {
  return dateSchema.safeParse(day).success && day >= start && day <= end ? day : start;
}

export function moveDay(day: string, offset: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function dayLabel(start: string, day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  const number = Math.round((date.getTime() - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1;
  return `Dia ${number} · ${formatter.format(date)}`;
}

export function activitiesForDay(
  activities: readonly Activity[],
  day: string,
  view: ItineraryView,
): Activity[] {
  const status = view === "program" ? "confirmed" : "proposed";
  return activities
    .filter((a) => a.day === day && a.status === status)
    .sort(
      (a, b) =>
        (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99") || a.id.localeCompare(b.id),
    );
}
