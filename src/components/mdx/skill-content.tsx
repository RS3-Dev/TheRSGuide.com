"use client";

import React from "react";
import { ExternalMark, Rows, Status } from "@/components/mdx/kit";
import { usePlayerData } from "@/components/player/player-data-context";
import { cn } from "@/lib/utils";
import skillsData from "@/utils/skills.json";
import { SkillRequirement } from "./skill-requirement";

export interface LevelRange {
  start: number;
  end: number;
  desc: string;
  link?: string;
  requirements?: { skill: string; level: number }[];
}

interface SkillContentProps {
  skill: string;
  requiredLevel?: number;
  hideHeader?: boolean;
  linkRanges?: boolean;
}

export const SkillContent: React.FC<SkillContentProps> = ({
  skill,
  requiredLevel,
  hideHeader = false,
  linkRanges = false,
}) => {
  const { playerData, getSkillLevel } = usePlayerData();
  const playerLevel = getSkillLevel(skill);
  const skillInfo = (skillsData as Record<string, LevelRange[]>)[skill.toLowerCase()] || [];
  const capitalizedSkill = skill.charAt(0).toUpperCase() + skill.slice(1);

  if (skillInfo.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No leveling guide available for {capitalizedSkill} yet.
      </div>
    );
  }

  return (
    <div>
      {/* The drawer shows its own header. */}
      {!hideHeader && (
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <img src={`/skills/${skill.toLowerCase()}.png`} alt="" className="size-8 object-contain" />
          <div>
            <h3 className="m-0 font-display text-xl">{capitalizedSkill}</h3>
            {playerData && playerLevel !== null && (
              <p className="m-0 text-meta text-muted-foreground">
                Current Level: {playerLevel}
                {requiredLevel && playerLevel < requiredLevel && (
                  <span className="ml-2 text-destructive">(Need {requiredLevel})</span>
                )}
                {requiredLevel && playerLevel >= requiredLevel && (
                  <span className="ml-2 text-success">(Requirement met!)</span>
                )}
              </p>
            )}
            {!playerData && requiredLevel && (
              <p className="m-0 text-meta text-muted-foreground">Required Level: {requiredLevel}</p>
            )}
          </div>
        </div>
      )}

      <Rows>
        {skillInfo.map((range, idx) => {
          const paragraphs = range.desc.split(/\r?\n|\\n/);
          const isCompleted = playerLevel !== null && playerLevel > range.end;
          const isCurrent = playerLevel !== null && playerLevel >= range.start && playerLevel <= range.end;
          const isTarget = requiredLevel !== undefined && range.start <= requiredLevel && range.end >= requiredLevel;

          // Format level display - show single level if start equals end
          const levelDisplay = range.start === range.end
            ? `Level ${range.start}`
            : `Levels ${range.start} - ${range.end}`;
          const rangeId = `${skill.toLowerCase()}-levels-${range.start}-${range.end}-${idx}`;
          const LevelTag = linkRanges ? "h3" : "span";

          return (
            <div
              key={idx}
              role="listitem"
              className="grid gap-x-4 gap-y-1 px-4 py-3 text-ui sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]"
            >
              <div className="flex items-baseline gap-3 sm:block">
                <LevelTag
                  id={linkRanges ? rangeId : undefined}
                  className="m-0 block scroll-mt-[5.5rem] font-sans text-ui font-bold tabular-nums"
                >
                  {levelDisplay}
                </LevelTag>
                {isCompleted ? (
                  <Status tone="done">Completed</Status>
                ) : isCurrent ? (
                  <Status tone="current">Current</Status>
                ) : isTarget ? (
                  <Status>Target</Status>
                ) : null}
              </div>
              <div className={cn("space-y-2", isCompleted && "text-muted-foreground")}>
                {paragraphs.map((paragraph, paragraphIndex) => (
                  <p key={paragraphIndex} className="m-0">
                    {paragraph}
                    {paragraphIndex === paragraphs.length - 1 && !!range.requirements?.length && (
                      <>
                        {" (also requires "}
                        {range.requirements.map((requirement, index, requirements) => (
                          <React.Fragment key={`${requirement.skill}-${requirement.level}`}>
                            {index > 0 && (index === requirements.length - 1 ? " and " : ", ")}
                            <SkillRequirement skill={requirement.skill} level={requirement.level} />
                          </React.Fragment>
                        ))}
                        {")"}
                      </>
                    )}
                  </p>
                ))}
              </div>
              {range.link && (
                <a
                  href={range.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 self-start justify-self-start text-primary hover:underline"
                >
                  Wiki
                  <ExternalMark />
                </a>
              )}
            </div>
          );
        })}
      </Rows>
    </div>
  );
};
