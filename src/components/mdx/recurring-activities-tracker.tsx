"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ExternalMark } from "@/components/mdx/kit";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { TableFrame } from "@/components/ui/table";
import { functionalStorageAllowed } from "@/lib/privacy-preferences";
import { cn } from "@/lib/utils";

export type ActivityFrequency = "daily" | "weekly" | "monthly";

export interface RecurringActivity {
  id: string;
  frequency: ActivityFrequency;
  activity: string;
  priority: number;
  stoppingPoint: string;
  notes: string;
  details?: string;
  href?: string;
}

interface RecurringActivitiesTrackerProps {
  activities: RecurringActivity[];
}

type CheckedState = Record<string, string>;

const STORAGE_KEY = "rs-guide-recurring-activities";

const frequencyLabels: Record<ActivityFrequency, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

function utcDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day));
}

function formatCycleDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getCycleStart(frequency: ActivityFrequency, now: Date) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();

  if (frequency === "daily") {
    return utcDate(year, month, day);
  }

  if (frequency === "monthly") {
    return utcDate(year, month, 1);
  }

  const todayMidnight = utcDate(year, month, day);
  const daysSinceWednesday = (now.getUTCDay() - 3 + 7) % 7;
  return new Date(todayMidnight.getTime() - daysSinceWednesday * 24 * 60 * 60 * 1000);
}

function getNextReset(frequency: ActivityFrequency, now: Date) {
  const start = getCycleStart(frequency, now);

  if (frequency === "daily") {
    return new Date(start.getTime() + 24 * 60 * 60 * 1000);
  }

  if (frequency === "monthly") {
    return utcDate(start.getUTCFullYear(), start.getUTCMonth() + 1, 1);
  }

  return new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
}

function getCycleKey(frequency: ActivityFrequency, now: Date) {
  return `${frequency}:${formatCycleDate(getCycleStart(frequency, now))}`;
}

function formatCountdown(target: Date, now: Date) {
  const remainingMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / (24 * 60 * 60));
  const hours = Math.floor((totalSeconds % (24 * 60 * 60)) / (60 * 60));
  const minutes = Math.floor((totalSeconds % (60 * 60)) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }

  return `${minutes}m ${seconds}s`;
}

function loadCheckedState(): CheckedState {
  if (typeof window === "undefined" || !functionalStorageAllowed()) return {};

  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function RecurringActivitiesTracker({ activities }: RecurringActivitiesTrackerProps) {
  const [checked, setChecked] = useState<CheckedState>({});
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setChecked(loadCheckedState());

    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  const cycleKeys = useMemo(
    () => ({
      daily: getCycleKey("daily", now),
      weekly: getCycleKey("weekly", now),
      monthly: getCycleKey("monthly", now),
    }),
    [now],
  );

  const sortedActivities = useMemo(
    () =>
      [...activities].sort((a, b) => {
        const frequencyOrder = { daily: 0, weekly: 1, monthly: 2 };
        return frequencyOrder[a.frequency] - frequencyOrder[b.frequency] || b.priority - a.priority;
      }),
    [activities],
  );

  const completedCount = sortedActivities.filter(
    (activity) => checked[activity.id] === cycleKeys[activity.frequency],
  ).length;

  const updateChecked = (next: CheckedState) => {
    setChecked(next);
    if (functionalStorageAllowed()) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  };

  const toggleActivity = (activity: RecurringActivity) => {
    const cycleKey = cycleKeys[activity.frequency];
    const next = { ...checked };

    if (next[activity.id] === cycleKey) {
      delete next[activity.id];
    } else {
      next[activity.id] = cycleKey;
    }

    updateChecked(next);
  };

  const clearCurrentCycles = () => {
    const next = { ...checked };

    for (const activity of sortedActivities) {
      if (next[activity.id] === cycleKeys[activity.frequency]) {
        delete next[activity.id];
      }
    }

    updateChecked(next);
  };

  return (
    <div className="space-y-4">
      <Card>
        <dl className="m-0 grid grid-cols-3 divide-x">
          {(["daily", "weekly", "monthly"] as ActivityFrequency[]).map((frequency) => (
            <div key={frequency} className="px-4 py-3">
              <dt className="text-meta text-muted-foreground">{frequencyLabels[frequency]} resets in</dt>
              <dd className="m-0 text-base font-bold tabular-nums">
                {formatCountdown(getNextReset(frequency, now), now)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-col gap-3 border-t px-4 py-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-ui font-bold">
              {completedCount} of {sortedActivities.length} current activities completed
            </div>
            <div className="text-meta text-muted-foreground">
              Checked items reset automatically at 00:00 game time for their daily, weekly, or monthly cycle.
            </div>
          </div>
          <Button type="button" variant="outline" className="self-start md:self-auto" onClick={clearCurrentCycles}>
            <RotateCcw data-icon="inline-start" />
            Clear current
          </Button>
        </div>
      </Card>

      <TableFrame>
        <table className="min-w-[42rem]">
          <thead>
            <tr>
              <th className="w-14">Done</th>
              <th>Activity</th>
              <th className="whitespace-nowrap">Time Left</th>
              <th className="text-center">Priority</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {sortedActivities.map((activity) => {
              const isChecked = checked[activity.id] === cycleKeys[activity.frequency];

              return (
                <tr key={activity.id} className={cn("[&>td]:align-top", isChecked && "[&>td]:text-muted-foreground")}>
                  <td>
                    <Checkbox
                      className="mt-0.5 size-5"
                      checked={isChecked}
                      onCheckedChange={() => toggleActivity(activity)}
                      aria-label={`${activity.activity} complete`}
                    />
                  </td>
                  <td className="font-semibold">
                    {activity.href ? (
                      <a
                        href={activity.href}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline"
                      >
                        {activity.activity}
                        <ExternalMark className="ml-1.5 inline align-[-.1em]" />
                      </a>
                    ) : (
                      activity.activity
                    )}
                  </td>
                  <td className="whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatCountdown(getNextReset(activity.frequency, now), now)}
                  </td>
                  <td className="text-center tabular-nums">{activity.priority}</td>
                  <td className="max-w-md">
                    <div>Stopping point: {activity.stoppingPoint}</div>
                    <div className="text-muted-foreground">{activity.notes}</div>
                    {activity.details ? <div className="mt-1 text-meta text-muted-foreground">{activity.details}</div> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableFrame>
    </div>
  );
}
