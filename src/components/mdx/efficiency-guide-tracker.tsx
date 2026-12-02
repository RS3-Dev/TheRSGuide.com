"use client";

import { ChevronDown, Eraser, ExternalLink, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PlayerSearch } from "@/components/mdx/player-search";
import { usePlayerData } from "@/components/player/player-data-context";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { TableFrame } from "@/components/ui/table";
import { efficiencyRowComplete } from "@/lib/efficiency-guide";
import { functionalStorageAllowed } from "@/lib/privacy-preferences";

export interface EfficiencyGuideRow {
  id: string;
  type: "quest" | "task";
  title: string;
  questName?: string;
  notes?: string;
}

export interface EfficiencyGuideSection {
  id: string;
  title: string;
  rows: EfficiencyGuideRow[];
}

export interface EfficiencyGuideData {
  sourceTitle: string;
  sourceUrl: string;
  sections: EfficiencyGuideSection[];
}

interface EfficiencyGuideTrackerProps {
  guide: EfficiencyGuideData;
}

type CheckedState = Record<string, boolean>;

const STORAGE_KEY = "rs-guide-efficiency-guide";
const IGNORE_PLAYER_STORAGE_KEY = "rs-guide-efficiency-guide-ignore-player";

function loadCheckedState(): CheckedState {
  if (typeof window === "undefined" || !functionalStorageAllowed()) return {};

  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function loadIgnorePlayerData(): boolean {
  if (typeof window === "undefined" || !functionalStorageAllowed()) return false;

  return localStorage.getItem(IGNORE_PLAYER_STORAGE_KEY) === "true";
}

function questUrl(questName: string) {
  return `https://runescape.wiki/w/${questName.replaceAll(" ", "_")}/Quick_guide`;
}

export function EfficiencyGuideTracker({ guide }: EfficiencyGuideTrackerProps) {
  const { isQuestComplete, lastSearch, loading, playerData, searchPlayer } = usePlayerData();
  const [manualChecked, setManualChecked] = useState<CheckedState>({});
  const [ignorePlayerData, setIgnorePlayerData] = useState(false);
  const [openSections, setOpenSections] = useState<CheckedState>(() => ({
    [guide.sections[0]?.id || ""]: true,
  }));

  useEffect(() => {
    setManualChecked(loadCheckedState());
    setIgnorePlayerData(loadIgnorePlayerData());
  }, []);

  const rows = useMemo(
    () => guide.sections.flatMap((section) => section.rows.map((row) => ({ ...row, sectionId: section.id }))),
    [guide.sections],
  );

  const questCompletion = useMemo(() => {
    const next: CheckedState = {};

    for (const row of rows) {
      if (row.type !== "quest" || !row.questName) continue;
      next[row.id] = isQuestComplete(row.questName) === true;
    }

    return next;
  }, [isQuestComplete, rows]);

  const isComplete = (row: EfficiencyGuideRow) => {
    return efficiencyRowComplete(row.id, { manualChecked, questCompletion, ignorePlayerData });
  };

  const completedCount = rows.filter(isComplete).length;

  const updateManualChecked = (next: CheckedState) => {
    setManualChecked(next);
    if (functionalStorageAllowed()) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  };

  const toggleRow = (row: EfficiencyGuideRow) => {
    const next = { ...manualChecked };

    if (next[row.id]) {
      delete next[row.id];
    } else {
      next[row.id] = true;
    }

    updateManualChecked(next);
  };

  const updateIgnorePlayerData = (next: boolean) => {
    setIgnorePlayerData(next);
    if (functionalStorageAllowed()) {
      localStorage.setItem(IGNORE_PLAYER_STORAGE_KEY, String(next));
    }
  };

  const reloadPlayer = () => {
    updateManualChecked({});
    updateIgnorePlayerData(false);
    if (lastSearch) void searchPlayer(lastSearch);
  };

  const clearAllTasks = () => {
    updateManualChecked({});
    updateIgnorePlayerData(true);
  };

  const toggleSection = (sectionId: string) => {
    setOpenSections((current) => ({
      ...current,
      [sectionId]: !current[sectionId],
    }));
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <PlayerSearch />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" onClick={reloadPlayer} disabled={loading}>
              <RotateCcw data-icon="inline-start" className={loading ? "animate-spin" : undefined} />
              Reload player
            </Button>
            <Button type="button" variant="outline" onClick={clearAllTasks}>
              <Eraser data-icon="inline-start" />
              Clear all tasks
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-sm font-semibold text-foreground">
              {completedCount} of {rows.length} steps complete
            </div>
            {ignorePlayerData && playerData ? (
              <div className="text-sm text-muted-foreground">
                Progress from {playerData.username} is hidden. Use Reload player to show it again.
              </div>
            ) : null}
          </div>
          <a
            href={guide.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <img
              src="/images/favicon/wiki-favicon.ico"
              alt=""
              aria-hidden="true"
              className="size-4"
            />
            Wiki Link
            <ExternalLink className="size-4" />
          </a>
        </div>
      </Card>

      {guide.sections.map((section) => {
        const sectionCompleted = section.rows.filter(isComplete).length;
        const isOpen = openSections[section.id] === true;

        return (
          <Card asChild key={section.id}>
            <section>
              <CardHeader asChild>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleSection(section.id)}
                  className="flex-col items-start gap-2 transition-colors hover:bg-muted md:flex-row md:items-center"
                >
                  <span className="flex items-center gap-2">
                    <ChevronDown
                      aria-hidden="true"
                      className={`size-4 text-muted-foreground transition-transform ${isOpen ? "rotate-0" : "-rotate-90"}`}
                    />
                    <CardTitle asChild>
                      <span>{section.title}</span>
                    </CardTitle>
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {sectionCompleted} of {section.rows.length} complete
                  </span>
                </button>
              </CardHeader>

            {isOpen ? (
              <TableFrame variant="flush">
                <table className="min-w-[680px]">
                  <thead>
                    <tr>
                      <th className="w-14">Done</th>
                      <th>Task</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {section.rows.map((row) => {
                      const checked = isComplete(row);

                      return (
                        <tr key={row.id} className="[&>td]:align-top">
                          <td>
                            <Checkbox
                              className="mt-0.5 size-5"
                              checked={checked}
                              onCheckedChange={() => toggleRow(row)}
                              aria-label={`${row.title} complete`}
                            />
                          </td>
                          <td className="font-semibold">
                            {row.type === "quest" && row.questName ? (
                              <a
                                href={questUrl(row.questName)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 hover:text-primary"
                              >
                                {row.title}
                                <ExternalLink className="size-3" />
                              </a>
                            ) : (
                              row.title
                            )}
                          </td>
                          <td className="max-w-xl text-muted-foreground">{row.notes || ""}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </TableFrame>
            ) : null}
            </section>
          </Card>
        );
      })}
    </div>
  );
}
