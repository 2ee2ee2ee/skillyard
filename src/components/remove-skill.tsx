"use client";

import { Check, Copy } from "lucide-react";
import { useCopy } from "@/components/copy-block";
import { agentInfo } from "@/data/reference";
import { SYSTEMS, useAgent, useSystem } from "@/lib/remembered";
import { BACKUPS, removeCommand, restoreCommand } from "@/lib/skill";
import type { AgentId, Skill } from "@/lib/types";

/** Both follow the agent and the system chosen in the install step. */
export function RemoveSkill({ skill }: { skill: Skill }) {
  const remembered = useAgent();
  const system = useSystem();
  const agent: AgentId = skill.installsIn.find((id) => id === remembered) ?? skill.installsIn[0];
  const { label, terminal } = SYSTEMS.find((option) => option.id === system)!;
  const where = `For ${agentInfo(agent).label} on ${label}. The install step changes both.`;

  return (
    <>
      <h3 id="remove">How to remove it</h3>
      <p>
        Paste this into {terminal}. It deletes the skill&apos;s folder, with any change you made in it. Files that you made
        with the skill stay, and so do backups of older copies.
      </p>
      <Command name="Remove command" copyName="Copy remove command" command={removeCommand(skill.slug, agent, system)} where={where} />
      <h3 id="restore">How to get an older copy back</h3>
      <p>
        When you install over a copy you already have, that copy moves to <code>{BACKUPS}</code> in your own folder. This puts
        the newest one back and keeps the installed one beside it. You can delete <code>{BACKUPS}</code> when you no longer need it.
      </p>
      <Command name="Restore command" copyName="Copy restore command" command={restoreCommand(skill.slug, agent, system)} where={where} />
    </>
  );
}

function Command({ name, copyName, command, where }: { name: string; copyName: string; command: string; where: string }) {
  const { state, copy } = useCopy(command);
  return (
    <>
      <pre tabIndex={0} aria-label={name}>
        <code className="select-all">{command}</code>
      </pre>
      <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-soft">
        <button type="button" onClick={copy} className="text-link inline-flex items-center gap-2 py-1.5 font-semibold">
          {state === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          {state === "copied" ? "Copied" : copyName}
        </button>
        <span role="status">{state === "failed" ? "Your browser blocked copying. Select the command and copy it yourself." : where}</span>
      </p>
    </>
  );
}
