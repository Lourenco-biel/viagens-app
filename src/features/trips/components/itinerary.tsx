"use client";

import { useState } from "react";
import { useApolloClient, useMutation } from "@apollo/client/react";
import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/feedback";
import {
  ADD_ACTIVITY,
  DELETE_ACTIVITY,
  SET_ACTIVITY_STATUS,
  VOTE_ACTIVITY,
  UPDATE_ACTIVITY,
  TRIP,
} from "../graphql/documents";
import type { TripDetail } from "../model/trip-detail";
import type { Activity } from "../model/activity";
import { ActivityDialog } from "./activity-dialog";
import { ItineraryNavigation } from "./itinerary-navigation";
import { ItineraryDay } from "./itinerary-day";
import { activitiesForDay, resolveDay, type ItineraryView } from "../lib/itinerary";
import { sameActivityValues } from "../lib/activity-values";
import { errorMessage } from "@/lib/graphql/error-message";
import { TripBudget } from "./trip-budget";

export function Itinerary({
  trip,
  viewerId,
  refreshError,
}: {
  trip: TripDetail;
  viewerId: string;
  refreshError?: string;
}) {
  const client = useApolloClient();
  const [add] = useMutation(ADD_ACTIVITY);
  const [remove] = useMutation(DELETE_ACTIVITY);
  const [confirm] = useMutation(SET_ACTIVITY_STATUS);
  const [vote] = useMutation(VOTE_ACTIVITY);
  const [update] = useMutation(UPDATE_ACTIVITY);
  const [editor, setEditor] = useState<{ activity?: Activity; initialDay?: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedDay, setSelectedDay] = useState(trip.startDate);
  const [view, setView] = useState<ItineraryView>("program");
  const day = resolveDay(selectedDay, trip.startDate, trip.endDate);
  if (day !== selectedDay) setSelectedDay(day);
  const editing = editor?.activity;
  const program = activitiesForDay(trip.activities, day, "program");
  const suggestions = activitiesForDay(trip.activities, day, "suggestions");
  const activities = view === "program" ? program : suggestions;

  async function run(action: () => Promise<unknown>, successMessage?: string) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      await action();
      if (successMessage) setMessage(successMessage);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  function openEditor(activity?: Activity) {
    setEditor({ activity: activity && { ...activity }, initialDay: day });
    setMessage("");
    setError("");
  }

  function focusDestination() {
    return document.getElementById("itinerary-day-heading");
  }

  return (
    <section aria-labelledby="roteiro-heading" className="space-y-6 [&_button]:min-h-11">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="roteiro-heading" className="text-2xl font-semibold">
            Roteiro
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Vote nas sugestões. O organizador confirma o que entra no roteiro.
          </p>
        </div>
        <Button
          id="suggest-activity"
          className="min-h-11"
          disabled={pending || Boolean(editor)}
          onClick={() => openEditor()}
        >
          <Plus aria-hidden="true" /> Sugerir passeio
        </Button>
      </div>
      <TripBudget trip={trip} refreshError={refreshError} />
      <ItineraryNavigation
        startDate={trip.startDate}
        endDate={trip.endDate}
        day={day}
        view={view}
        counts={{ program: program.length, suggestions: suggestions.length }}
        disabled={pending || Boolean(editor)}
        onDayChange={setSelectedDay}
        onViewChange={setView}
      />
      {error && <ErrorState message={error} />}
      {message && (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      )}
      <ItineraryDay
        startDate={trip.startDate}
        day={day}
        view={view}
        activities={activities}
        isOwner={trip.isOwner}
        viewerId={viewerId}
        disabled={pending || Boolean(editor)}
        onEdit={openEditor}
        onVote={(a) => run(() => vote({ variables: { id: a.id, voted: !a.votedByMe } }))}
        onConfirm={(a) =>
          run(
            () => confirm({ variables: { id: a.id, confirmed: a.status !== "confirmed" } }),
            a.status === "confirmed"
              ? "Passeio movido para Sugestões."
              : "Passeio movido para Programação.",
          )
        }
        onRemove={(a) => run(() => remove({ variables: { id: a.id } }), "Passeio removido.")}
      />
      {editor && (
        <ActivityDialog
          activity={editing}
          currentActivity={trip.activities.find((a) => a.id === editing?.id)}
          startDate={trip.startDate}
          endDate={trip.endDate}
          initialDay={editor.initialDay}
          fallbackFocus={focusDestination}
          onCloseAction={() => setEditor(null)}
          onReloadAction={
            editing &&
            (async () => {
              const result = await client.query({
                query: TRIP,
                variables: { id: trip.id },
                fetchPolicy: "network-only",
              });
              const current = result.data?.trip.activities.find((a) => a.id === editing.id);
              if (!current)
                throw new CombinedGraphQLErrors({
                  errors: [
                    {
                      message: "Passeio não encontrado ou sem acesso.",
                      extensions: { code: "NOT_FOUND" },
                    },
                  ],
                });
              setEditor({ activity: { ...current } });
            })
          }
          onSaveAction={async (input) => {
            if (editing) {
              await update({
                variables: { id: editing.id, input, expectedVersion: editing.version },
              });
              if (!sameActivityValues(editing, input)) {
                setSelectedDay(input.day);
                setView("suggestions");
              }
              setMessage(
                sameActivityValues(editing, input)
                  ? "Nenhuma alteração para salvar."
                  : "Passeio atualizado. A votação foi reiniciada.",
              );
            } else {
              await add({ variables: { tripId: trip.id, input } });
              setSelectedDay(input.day);
              setView("suggestions");
              setMessage("Passeio adicionado às sugestões.");
            }
            setEditor(null);
          }}
        />
      )}
      <p className="text-xs text-muted-foreground">
        Os custos são estimativas informadas pelo grupo, em reais. Não incluem hospedagem,
        transporte ou reservas.
      </p>
    </section>
  );
}
