"use client";

import { Fragment, useLayoutEffect, useRef } from "react";
import type { Activity } from "../model/activity";
import { dayLabel, type ItineraryView } from "../lib/itinerary";
import { ActivityCard } from "./activity-card";

export function ItineraryDay({
  startDate,
  day,
  view,
  activities,
  isOwner,
  viewerId,
  disabled,
  onEdit,
  onVote,
  onConfirm,
  onRemove,
}: {
  startDate: string;
  day: string;
  view: ItineraryView;
  activities: readonly Activity[];
  isOwner: boolean;
  viewerId: string;
  disabled: boolean;
  onEdit: (activity: Activity) => void;
  onVote: (activity: Activity) => Promise<void>;
  onConfirm: (activity: Activity) => Promise<void>;
  onRemove: (activity: Activity) => Promise<void>;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const focused = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (disabled || !focused.current || focused.current.isConnected) return;
    if (document.activeElement === document.body) heading.current?.focus();
    focused.current = null;
  });
  return (
    <div
      className="min-w-0 space-y-4"
      onFocusCapture={(event) => {
        focused.current = event.target;
      }}
    >
      <h3
        id="itinerary-day-heading"
        ref={heading}
        tabIndex={-1}
        className="rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring"
      >
        {view === "program" ? "Programação" : "Sugestões"} · {dayLabel(startDate, day)}
      </h3>
      <p className="text-sm text-muted-foreground">Horários locais dos passeios</p>
      {!activities.length && (
        <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">
          {view === "program"
            ? "Nenhum passeio confirmado neste dia"
            : "Nenhuma sugestão neste dia"}
        </p>
      )}
      {activities.map((activity, index) => (
        <Fragment key={activity.id}>
          {activity.startTime === null &&
            (index === 0 || activities[index - 1].startTime !== null) && (
              <p className="text-sm font-semibold">Horário a definir</p>
            )}
          <ActivityCard
            activity={activity}
            isOwner={isOwner}
            viewerId={viewerId}
            disabled={disabled}
            onEdit={() => onEdit(activity)}
            onVote={() => onVote(activity)}
            onConfirm={() => onConfirm(activity)}
            onRemove={() => onRemove(activity)}
          />
        </Fragment>
      ))}
    </div>
  );
}
