"use client";

import { Check, Copy } from "lucide-react";
import { Fragment, useState } from "react";
import { PLATFORMS } from "@/data/reference";
import { formatPrice, installCommand } from "@/lib/skill";
import type { PlatformId, Skill } from "@/lib/types";

/**
 * Sits under the license and permissions on the skill's label. The command isn't
 * on the page at all until the reader confirms they have read them.
 */
export function InstallPanel({ skill }: { skill: Skill }) {
  const agents = PLATFORMS.filter((p) => p.kind === "agent" && skill.worksWith.includes(p.id));
  const [agent, setAgent] = useState<PlatformId | undefined>(agents[0]?.id);
  const [accepted, setAccepted] = useState(false);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  if (skill.scan.status === "pending") {
    return (
      <>
        <h2 className="text-xl">Not ready to install</h2>
        <p className="mt-1">This version is still waiting for its malware scan. Installing opens once the scan passes.</p>
      </>
    );
  }

  const command = installCommand(skill, agent);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };

  return (
    <>
      <h2 className="text-xl">Install</h2>
      <label className="mt-2 flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(event) => {
            setAccepted(event.target.checked);
            setCopied(null);
          }}
        />
        I&apos;ve read the license and permissions above
      </label>

      {accepted && (
        <div className="mt-3">
          {agents.length > 0 && (
            <div className="mb-3">
              <label htmlFor="agent" className="mb-1 block font-bold">
                Install for
              </label>
              <select
                id="agent"
                className="field"
                value={agent}
                onChange={(event) => {
                  setAgent(event.target.value as PlatformId);
                  setCopied(null);
                }}
              >
                {agents.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <code className="block rounded-md bg-label-ink p-3.5 font-code text-sm leading-6 text-[#fff3d3] [font-variant-ligatures:none] select-all">
            {/* Each part stays whole, so a line never breaks inside "--agent". */}
            {command.split(" ").map((part, index) => (
              <Fragment key={part}>
                {index > 0 && " "}
                <span className="inline-block max-w-full break-words">{part}</span>
              </Fragment>
            ))}
          </code>
          <button type="button" className="btn btn-dark mt-3 w-full" onClick={copy}>
            {copied === "yes" ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            {copied === "yes" ? "Copied" : "Copy command"}
          </button>
          <p role="status" className="mt-2 text-[0.95rem]">
            {copied === "failed" && "Your browser blocked copying. Select the command and copy it yourself. "}
            {skill.price > 0 && `This skill costs ${formatPrice(skill.price)}. Checkout isn't built, so nothing is charged. `}
            The command is a sample. There is no installer to run it yet.
          </p>
        </div>
      )}
    </>
  );
}
