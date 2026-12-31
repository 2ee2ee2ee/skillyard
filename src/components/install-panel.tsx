"use client";

import { Check, Copy } from "lucide-react";
import { Fragment, useState } from "react";
import { useCopy } from "@/components/copy-block";
import { PLATFORMS } from "@/data/reference";
import { rememberAgent, useAgent } from "@/lib/remembered";
import { formatPrice, installCommand } from "@/lib/skill";
import type { PlatformId, Skill } from "@/lib/types";

/**
 * Sits under the license and permissions on the skill's label. The button is always there, so it is
 * clear where installing happens. It stays gray, and the command stays off the page, until the reader
 * confirms they have read both.
 */
export function InstallPanel({ skill }: { skill: Skill }) {
  const agents = PLATFORMS.filter((p) => p.kind === "agent" && skill.worksWith.includes(p.id));
  const remembered = useAgent();
  // Start with the agent chosen last time, if this skill works with it.
  const agent: PlatformId | undefined = (agents.find((option) => option.id === remembered) ?? agents[0])?.id;
  const [accepted, setAccepted] = useState(false);
  const command = installCommand(skill, agent);
  const { state: copied, copy } = useCopy(command);

  if (skill.scan.status === "pending") {
    return (
      <>
        <h2 className="text-xl">Not ready to install</h2>
        <p className="mt-1">This version is still waiting for its malware scan. Installing opens once the scan passes.</p>
      </>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl">Install</h2>
        {agents.length > 0 && (
          <span className="flex items-center gap-2">
            <label htmlFor="agent">for</label>
            <select id="agent" className="field agent-field" value={agent} onChange={(event) => rememberAgent(event.target.value)}>
              {agents.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </span>
        )}
      </div>
      <label className="mt-2 flex min-h-11 items-center gap-3 leading-tight">
        <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
        I&apos;ve read the license and permissions above
      </label>
      {accepted && (
        <code className="mt-2 block rounded-[3px] bg-label-ink p-3.5 font-code text-sm leading-6 text-[#fff3d3] [font-variant-ligatures:none] select-all">
          {/* Each part stays whole, so a line never breaks inside "--agent". */}
          {command.split(" ").map((part, index) => (
            <Fragment key={part}>
              {index > 0 && " "}
              <span className="inline-block max-w-full break-words">{part}</span>
            </Fragment>
          ))}
        </code>
      )}
      <button
        type="button"
        className="btn btn-dark mt-2 w-full"
        disabled={!accepted}
        aria-describedby="install-note"
        onClick={copy}
      >
        {copied === "copied" ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
        {copied === "copied" ? "Copied" : "Copy install command"}
      </button>
      <p id="install-note" role="status" className="mt-2 text-[0.95rem]">
        {!accepted ? (
          "Tick the box to unlock the command."
        ) : (
          <>
            {copied === "failed" && "Your browser blocked copying. Select the command and copy it yourself. "}
            {skill.price > 0 && `This skill costs ${formatPrice(skill.price)}. Checkout isn't built, so nothing is charged. `}
            The command is a sample. There is no installer to run it yet.
          </>
        )}
      </p>
    </>
  );
}
