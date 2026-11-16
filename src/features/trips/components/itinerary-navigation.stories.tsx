import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ItineraryNavigation } from "./itinerary-navigation";
import type { ItineraryView } from "../lib/itinerary";

const meta = {
  title: "Viagens/ItineraryNavigation",
  component: ItineraryNavigation,
  tags: ["autodocs"],
  args: {
    startDate: "2026-12-10",
    endDate: "2026-12-12",
    day: "2026-12-10",
    view: "program",
    counts: { program: 3, suggestions: 2 },
    onDayChange: () => {},
    onViewChange: () => {},
  },
  render: function Preview(args) {
    const [day, setDay] = useState(args.day);
    const [view, setView] = useState<ItineraryView>(args.view);
    return (
      <ItineraryNavigation
        {...args}
        day={day}
        view={view}
        onDayChange={setDay}
        onViewChange={setView}
      />
    );
  },
} satisfies Meta<typeof ItineraryNavigation>;
export default meta;
type Story = StoryObj<typeof meta>;
export const PrimeiroDia: Story = {};
export const UltimoDia: Story = { args: { day: "2026-12-12" } };
export const UmDia: Story = { args: { endDate: "2026-12-10" } };
export const PeriodoLongo: Story = {
  args: { startDate: "2000-01-01", endDate: "2100-01-01", day: "2100-01-01" },
};
