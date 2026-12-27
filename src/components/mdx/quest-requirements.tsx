"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";

import {
  ExternalMark,
  GroupTitle,
  PlayerLookupField,
  StatusIcon,
  listRowClassName,
} from "@/components/mdx/kit";
import { usePlayerData } from "@/components/player/player-data-context";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { functionalStorageAllowed } from "@/lib/privacy-preferences";
import { cn } from "@/lib/utils";
import { resolveAllRequirements, filterQuestTree, QuestTreeNode } from "@/utils/quest-requirements";
import { SkillDrawer } from "./skill-drawer";
import questsData from "@/data/quests.json";

const ONLY_MISSING_STORAGE_KEY = "rs-guide-quest-requirements-only-missing";

function loadOnlyMissing(): boolean {
  if (typeof window === "undefined" || !functionalStorageAllowed()) return false;

  return localStorage.getItem(ONLY_MISSING_STORAGE_KEY) === "true";
}

interface SkillRequirement {
  skill: string;
  level: number;
}

interface ManualRequirements {
  quest?: string;
  quests?: string[];
  totalSkills?: SkillRequirement[];
  other?: string[];
}

interface QuestRequirementsProps {
  questName?: string;
  skills?: SkillRequirement[];
  quests?: string[];
  other?: string[];
  manualRequirements?: ManualRequirements;
}

interface SkillRequirementItemProps {
  skill: string;
  level: number;
  onClick: () => void;
}

const wikiGuideUrl = (quest: string) =>
  `https://runescape.wiki/w/${quest.replace(/ /g, "_")}/Quick_guide`;

const SkillRequirementItem: React.FC<SkillRequirementItemProps> = ({ skill, level, onClick }) => {
  const { playerData, getSkillLevel } = usePlayerData();

  const playerLevel = getSkillLevel(skill);
  const met = playerLevel !== null && playerLevel >= level;
  const showStatus = playerData !== null;

  const capitalizedSkill = skill.charAt(0).toUpperCase() + skill.slice(1).toLowerCase();

  return (
    <button type="button" onClick={onClick} className={listRowClassName} title={`${capitalizedSkill} training guide`}>
      <img src={`/skills/${skill.toLowerCase()}.png`} alt="" className="size-5 shrink-0 object-contain" />
      <span className="flex-1">{level} {capitalizedSkill}</span>
      {showStatus && !met && (
        <span className="text-meta text-destructive tabular-nums">You have {playerLevel ?? 1}</span>
      )}
      {showStatus && met && (
        <>
          <StatusIcon met />
          <span className="sr-only">Requirement met</span>
        </>
      )}
    </button>
  );
};

interface QuestRequirementItemProps {
  quest: string;
  expanded?: boolean;
  onToggle?: () => void;
  childrenId?: string;
}

const QuestRequirementItem: React.FC<QuestRequirementItemProps> = ({ quest, expanded, onToggle, childrenId }) => {
  const { playerData, isQuestComplete } = usePlayerData();

  const completed = isQuestComplete(quest);
  const showStatus = playerData !== null && completed !== null;

  return (
    <div className="flex items-center">
      {onToggle && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={childrenId}
          aria-label={`${expanded ? "Hide" : "Show"} ${quest} requirements`}
          title={`${expanded ? "Hide" : "Show"} requirements`}
          className="flex size-8 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight aria-hidden="true" className={cn("size-4 transition-transform", expanded && "rotate-90")} />
        </button>
      )}
      <a
        href={wikiGuideUrl(quest)}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(listRowClassName, "group min-w-0 flex-1", onToggle && "pl-1")}
      >
        <span className="flex-1">{quest}</span>
        <ExternalMark className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100" />
        {showStatus && (
          <>
            <StatusIcon met={completed} />
            <span className="sr-only">{completed ? "Completed" : "Not completed"}</span>
          </>
        )}
      </a>
    </div>
  );
};

const DEFAULT_VISIBLE_DEPTH = 3;

const countQuests = (nodes: QuestTreeNode[]): number =>
  nodes.reduce((total, node) => total + 1 + countQuests(node.children), 0);

const countCollapsed = (nodes: QuestTreeNode[], depth = 0): number =>
  depth >= DEFAULT_VISIBLE_DEPTH
    ? countQuests(nodes)
    : nodes.reduce((total, node) => total + countCollapsed(node.children, depth + 1), 0);

const QuestTreeItem: React.FC<{ node: QuestTreeNode; depth?: number; expandAll?: boolean }> = ({
  node,
  depth = 0,
  expandAll = false,
}) => {
  const collapsible = node.children.length > 0 && depth >= DEFAULT_VISIBLE_DEPTH - 1;
  const [expanded, setExpanded] = useState(!collapsible || expandAll);
  const childrenId = useId();

  return (
    <div>
      <div style={{ marginLeft: `${depth}rem` }}>
        <QuestRequirementItem
          quest={node.name}
          expanded={collapsible ? expanded : undefined}
          onToggle={collapsible ? () => setExpanded((previous) => !previous) : undefined}
          childrenId={collapsible ? childrenId : undefined}
        />
      </div>
      {node.children.length > 0 && (
        <div id={childrenId} hidden={!expanded}>
          {expanded && node.children.map((child, idx) => (
            <QuestTreeItem
              key={`${child.name}-${idx}`}
              node={child}
              depth={depth + 1}
              expandAll={expandAll}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const QuestRequirements: React.FC<QuestRequirementsProps> = ({
  questName,
  skills = [],
  quests = [],
  other = [],
  manualRequirements,
}) => {
  const { playerData, getSkillLevel, isQuestComplete } = usePlayerData();
  const [selectedSkill, setSelectedSkill] = useState<{ skill: string; level: number } | null>(null);
  const [expandAll, setExpandAll] = useState(false);
  const [showOnlyMissing, setShowOnlyMissing] = useState(false);
  const onlyMissingId = useId();

  useEffect(() => {
    setShowOnlyMissing(loadOnlyMissing());
  }, []);

  const updateShowOnlyMissing = (next: boolean) => {
    setShowOnlyMissing(next);
    if (functionalStorageAllowed()) {
      localStorage.setItem(ONLY_MISSING_STORAGE_KEY, String(next));
    }
  };

  // Look up quest data from JSON if questName is provided
  const questFromJson = useMemo(() => {
    if (manualRequirements) return null; // Manual overrides skip JSON lookup
    if (!questName) return null;
    return questsData.Quests.find(
      (q: { name: string }) => q.name.toLowerCase() === questName.toLowerCase()
    );
  }, [questName, manualRequirements]);

  // Determine the effective requirements
  const effectiveRequirements = useMemo(() => {
    // Manual requirements take priority
    if (manualRequirements) {
      return {
        name: manualRequirements.quest || questName || "",
        skills: manualRequirements.totalSkills || [],
        quests: manualRequirements.quests || [],
        other: other,
      };
    }

    // Use quest from JSON if found
    if (questFromJson) {
      return {
        name: questFromJson.name,
        skills: questFromJson.requirements?.skill || [],
        quests: questFromJson.requirements?.quest || [],
        other: [...(questFromJson.requirements?.other ?? []), ...other],
      };
    }

    // Fall back to props (legacy behavior)
    return {
      name: questName || "",
      skills: skills,
      quests: quests,
      other: other,
    };
  }, [manualRequirements, questFromJson, questName, skills, quests, other]);

  const questCompleted = playerData !== null && !!effectiveRequirements.name
    && isQuestComplete(effectiveRequirements.name) === true;

  // Recursively resolve all requirements
  const resolved = useMemo(() => {
    return resolveAllRequirements(
      effectiveRequirements.quests,
      effectiveRequirements.skills,
      effectiveRequirements.other
    );
  }, [effectiveRequirements]);

  const visibleSkills = useMemo(
    () =>
      showOnlyMissing
        ? resolved.skills.filter(({ skill, level }) => (getSkillLevel(skill) ?? 0) < level)
        : resolved.skills,
    [resolved.skills, showOnlyMissing, getSkillLevel]
  );
  const visibleQuestTree = useMemo(
    () =>
      showOnlyMissing
        ? filterQuestTree(resolved.questTree, (quest) => isQuestComplete(quest) !== true)
        : resolved.questTree,
    [resolved.questTree, showOnlyMissing, isQuestComplete]
  );
  const visibleQuestCount = useMemo(() => countQuests(visibleQuestTree), [visibleQuestTree]);

  const hasSkills = visibleSkills.length > 0;
  const hasQuests = visibleQuestTree.length > 0;
  const hasOther = resolved.other.length > 0;
  const collapsedCount = useMemo(() => countCollapsed(visibleQuestTree), [visibleQuestTree]);
  const canFilter =
    playerData !== null && (resolved.skills.length > 0 || resolved.questTree.length > 0);

  // Only show the empty state if there's no quest name and no requirements at all
  if (
    !effectiveRequirements.name &&
    resolved.skills.length === 0 &&
    resolved.questTree.length === 0 &&
    !hasOther
  ) {
    return (
      <Card className="px-4 py-3">
        <p className="m-0 text-ui text-muted-foreground">No requirements for this content.</p>
      </Card>
    );
  }

  return (
    <>
      <Card>
        {effectiveRequirements.name && (
          <a
            href={wikiGuideUrl(effectiveRequirements.name)}
            aria-label={`${effectiveRequirements.name} quest guide${questCompleted ? ", Completed" : ""}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 border-b px-4 py-3 text-base font-bold text-foreground no-underline transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <img src="/images/favicon/wiki-favicon.ico" alt="" className="size-5" />
            <span className="min-w-0 flex-1">{effectiveRequirements.name} quest guide</span>
            {questCompleted && <StatusIcon met />}
            <ExternalMark />
          </a>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <PlayerLookupField debounceMs={1000} />
          {canFilter && (
            <Label className="cursor-pointer text-ui font-normal" htmlFor={onlyMissingId}>
              Only show what I'm missing
              <Switch
                checked={showOnlyMissing}
                id={onlyMissingId}
                onCheckedChange={updateShowOnlyMissing}
              />
            </Label>
          )}
        </div>

        <div className="grid gap-x-4 gap-y-5 px-2 pt-3 pb-3 md:grid-cols-2">
          <div>
            <GroupTitle className="flex min-h-8 items-center px-2">Skill Requirements</GroupTitle>
            {hasSkills ? (
              visibleSkills.map((req) => (
                <SkillRequirementItem
                  key={`${req.skill}-${req.level}`}
                  skill={req.skill}
                  level={req.level}
                  onClick={() => setSelectedSkill({ skill: req.skill, level: req.level })}
                />
              ))
            ) : (
              <p className="m-0 px-2 text-ui text-muted-foreground">
                {showOnlyMissing && resolved.skills.length > 0
                  ? "You meet every skill requirement"
                  : "No skill requirements"}
              </p>
            )}
          </div>

          <div>
            <div className="flex min-h-8 items-center justify-between gap-2 pl-2">
              <GroupTitle>Quest Requirements {hasQuests && `(${visibleQuestCount})`}</GroupTitle>
              {collapsedCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-meta text-muted-foreground"
                  onClick={() => setExpandAll((previous) => !previous)}
                >
                  {expandAll ? "Collapse" : `Expand all (${collapsedCount})`}
                </Button>
              )}
            </div>
            {hasQuests ? (
              visibleQuestTree.map((tree, idx) => (
                <QuestTreeItem
                  key={`${tree.name}-${idx}-${expandAll}-${showOnlyMissing}`}
                  node={tree}
                  expandAll={expandAll}
                />
              ))
            ) : (
              <p className="m-0 px-2 text-ui text-muted-foreground">
                {showOnlyMissing && resolved.questTree.length > 0
                  ? "You've completed every quest requirement"
                  : "No quest requirements"}
              </p>
            )}
          </div>
        </div>

        {hasOther && (
          <div className="border-t px-4 py-3">
            <GroupTitle>Other Requirements</GroupTitle>
            <ul className="m-0 mt-1.5 list-disc space-y-1 pl-5 text-ui">
              {resolved.other.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Skill Training Drawer */}
      <SkillDrawer
        skill={selectedSkill?.skill ?? null}
        requiredLevel={selectedSkill?.level}
        open={selectedSkill !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedSkill(null);
        }}
      />
    </>
  );
};
