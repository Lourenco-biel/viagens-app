"use client";

import { useId, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dayLabel, moveDay, resolveDay, type ItineraryView } from "../lib/itinerary";

export function ItineraryNavigation({
  startDate,
  endDate,
  day,
  view,
  counts,
  disabled = false,
  onDayChange,
  onViewChange,
}: {
  startDate: string;
  endDate: string;
  day: string;
  view: ItineraryView;
  counts: Record<ItineraryView, number>;
  disabled?: boolean;
  onDayChange: (day: string) => void;
  onViewChange: (view: ItineraryView) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(day);
  const [previousDay, setPreviousDay] = useState(day);
  const [showError, setShowError] = useState(false);
  if (previousDay !== day) {
    setPreviousDay(day);
    setDraft(day);
    setShowError(false);
  }
  const valid = Boolean(draft) && resolveDay(draft, startDate, endDate) === draft;
  function navigate(offset: number) {
    const next = moveDay(day, offset);
    setDraft(next);
    setShowError(false);
    onDayChange(next);
  }
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          aria-label="Dia anterior"
          disabled={disabled || day === startDate}
          onClick={() => navigate(-1)}
        >
          <ArrowLeft aria-hidden="true" />
        </Button>
        <div className="min-w-0 flex-1 basis-40 space-y-1">
          <label htmlFor={id} className="text-sm font-medium">
            Dia do roteiro
          </label>
          <Input
            id={id}
            type="date"
            className="min-h-11 min-w-0"
            min={startDate}
            max={endDate}
            value={draft}
            disabled={disabled}
            aria-invalid={showError && !valid}
            aria-describedby={showError && !valid ? id + "-error" : undefined}
            onBlur={() => setShowError(!valid)}
            onChange={(event) => {
              const value = event.target.value;
              setDraft(value);
              setShowError(false);
              if (value && resolveDay(value, startDate, endDate) === value) onDayChange(value);
            }}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          aria-label="Próximo dia"
          disabled={disabled || day === endDate}
          onClick={() => navigate(1)}
        >
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
      {showError && !valid && (
        <p id={id + "-error"} role="alert" className="text-sm text-destructive">
          Escolha um dia dentro do período da viagem.
        </p>
      )}
      <p className="text-sm text-muted-foreground">{dayLabel(startDate, day)}</p>
      <div role="group" aria-label="Visualização do roteiro" className="flex flex-wrap gap-2">
        {(
          [
            ["program", "Programação"],
            ["suggestions", "Sugestões"],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            type="button"
            className="min-h-11"
            variant={view === value ? "default" : "outline"}
            aria-pressed={view === value}
            disabled={disabled}
            onClick={() => onViewChange(value)}
          >
            {label} ({counts[value]})
          </Button>
        ))}
      </div>
    </div>
  );
}
