"use client";

import React from "react";
import { useSearchParams } from "react-router";
import { usePlayerData } from "@/components/player/player-data-context";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { canonicalSkillName, RUNESCAPE_SKILLS } from "@/lib/player-profile";
import { SkillContent } from "./skill-content";

const allSkills = RUNESCAPE_SKILLS.map((skill) => skill.toLowerCase());

const skillSlots: Array<string | null> = allSkills.length % 2
  ? [...allSkills, null]
  : allSkills;

const SkillButton: React.FC<{
  skill: string;
  isSelected: boolean;
  onClick: () => void;
}> = ({ skill, isSelected, onClick }) => {
  const { getSkillLevel } = usePlayerData();
  const playerLevel = getSkillLevel(skill);
  const capitalizedSkill = skill.charAt(0).toUpperCase() + skill.slice(1);

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      title={`${capitalizedSkill}${playerLevel ? ` (${playerLevel})` : ""}`}
      className={cn(
        "flex size-9 items-center justify-center rounded-sm border border-transparent outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
        isSelected && "border-primary bg-muted"
      )}
    >
      <img
        src={`/skills/${skill.toLowerCase()}.png`}
        alt={capitalizedSkill}
        className="size-7 block"
      />
    </button>
  );
};

export const SkillTrainingLookup: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSkill = canonicalSkillName(searchParams.get("skill") ?? "")?.toLowerCase() ?? "attack";

  const selectSkill = (skill: string) => {
    if (skill === selectedSkill) return;
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("skill", skill);
      return next;
    });
  };

  return (
    <Card>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] place-items-center gap-1 border-b p-2 md:grid-cols-[repeat(15,minmax(0,1fr))]">
        {skillSlots.map((skill, index) => (
          skill
            ? (
              <SkillButton
                key={skill}
                skill={skill}
                isSelected={selectedSkill === skill}
                onClick={() => selectSkill(skill)}
              />
            )
            : <span key={`empty-skill-${index}`} className="size-9" aria-hidden="true" />
        ))}
      </div>

      <SkillContent skill={selectedSkill} linkRanges />
    </Card>
  );
};
