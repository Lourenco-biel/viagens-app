import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ItineraryDay } from "./itinerary-day";
import type { Activity } from "../model/activity";

const activity: Activity = {
  id: "park",
  title: "Passeio pelo parque e pelos jardins do centro histórico",
  day: "2026-12-10",
  startTime: "09:00",
  location: "Centro",
  estimatedCost: 20,
  createdBy: "owner",
  status: "confirmed",
  votes: 2,
  votedByMe: false,
  version: 1,
};
const meta = {
  title: "Viagens/ItineraryDay",
  component: ItineraryDay,
  tags: ["autodocs"],
  args: {
    startDate: activity.day,
    day: activity.day,
    view: "program",
    activities: [
      activity,
      { ...activity, id: "museum", title: "Museu", startTime: "09:00" },
      { ...activity, id: "dinner", title: "Jantar", startTime: null },
    ],
    isOwner: true,
    viewerId: "owner",
    disabled: false,
    onEdit: () => {},
    onVote: async () => {},
    onConfirm: async () => {},
    onRemove: async () => {},
  },
} satisfies Meta<typeof ItineraryDay>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Programacao: Story = {};
export const Sugestoes: Story = {
  args: { view: "suggestions", activities: [{ ...activity, status: "proposed" }] },
};
export const ProgramacaoVazia: Story = { args: { activities: [] } };
export const SugestoesVazias: Story = { args: { view: "suggestions", activities: [] } };
