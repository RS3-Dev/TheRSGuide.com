"use client";

import React from "react";
import { useSearchParams } from "react-router";
import { usePlayerData } from "@/components/player/player-data-context";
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
      className={`size-9 flex items-center justify-center rounded border transition-all ${
        isSelected
          ? "border-primary bg-primary/20"
          : "border-transparent hover:border-border hover:bg-muted/50"
      }`}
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
    <div className="space-y-4">
      {/* Skill Icon Grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] place-items-center gap-1 p-2 border border-border rounded-lg bg-card md:grid-cols-[repeat(15,minmax(0,1fr))] ">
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

      {/* Selected Skill Content */}
      <div className="p-4 border border-border rounded-lg bg-card">
        <SkillContent skill={selectedSkill} linkRanges />
      </div>
    </div>
  );
};
