"use client";

import { Check, Copy } from "lucide-react";
import { useCopy } from "@/components/copy-block";
import { agentInfo } from "@/data/reference";
import { SYSTEMS, useAgent, useSystem } from "@/lib/remembered";
import { removeCommand } from "@/lib/skill";
import type { Skill } from "@/lib/types";

/** Follows the agent and the system chosen in the install step. */
export function RemoveSkill({ skill }: { skill: Skill }) {
  const remembered = useAgent();
  const system = useSystem();
  const agent = skill.worksWith.find((id) => id === remembered) ?? skill.worksWith[0];
  const { label, terminal } = SYSTEMS.find((option) => option.id === system)!;
  const command = removeCommand(skill.slug, agent, system);
  const { state, copy } = useCopy(command);

  return (
    <>
      <h3 id="remove">How to remove it</h3>
      <p>
        Paste this into {terminal}. It deletes the skill&apos;s folder, which is everything the install command added.
        Files that you made with the skill stay.
      </p>
      <pre tabIndex={0} aria-label="Remove command">
        <code className="select-all">{command}</code>
      </pre>
      <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-soft">
        <button type="button" onClick={copy} className="text-link inline-flex items-center gap-2 py-1.5 font-semibold">
          {state === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          {state === "copied" ? "Copied" : "Copy remove command"}
        </button>
        <span role="status">
          {state === "failed"
            ? "Your browser blocked copying. Select the command and copy it yourself."
            : `For ${agentInfo(agent).label} on ${label}. The install step changes both.`}
        </span>
      </p>
    </>
  );
}
