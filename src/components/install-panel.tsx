"use client";

import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import { useCopy } from "@/components/copy-block";
import { AGENTS } from "@/data/reference";
import { SYSTEMS, rememberAgent, rememberSystem, useAgent, useSystem } from "@/lib/remembered";
import { downloadUrl, formatSize, installCommand } from "@/lib/skill";
import type { Package, Skill } from "@/lib/types";

/**
 * Sits under the license and permissions on the skill's label. The buttons are always there, so it is
 * clear where installing happens. They stay gray, and the command and the download link stay off the
 * page, until the reader confirms they have read both.
 */
export function InstallPanel({ skill, pack }: { skill: Skill; pack: Package }) {
  const agents = AGENTS.filter((agent) => skill.worksWith.includes(agent.id));
  const remembered = useAgent();
  // Start with the agent chosen last time, if this skill works with it.
  const agent = (agents.find((option) => option.id === remembered) ?? agents[0]).id;
  const system = useSystem();
  const terminal = SYSTEMS.find((option) => option.id === system)!.terminal;
  const [accepted, setAccepted] = useState(false);
  const command = installCommand(pack, agent, system);
  const { state: copied, copy } = useCopy(command);

  return (
    <>
      <h2 className="text-xl">Install</h2>
      <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-2 max-[24rem]:grid-cols-1">
        <span className="flex items-center gap-2">
          <label htmlFor="agent" className="min-w-6">for</label>
          <select id="agent" className="field agent-field min-w-0 flex-1" value={agent} onChange={(event) => rememberAgent(event.target.value)}>
            {agents.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </span>
        <span className="flex items-center gap-2">
          <label htmlFor="system" className="min-w-6">on</label>
          <select id="system" className="field agent-field min-w-0 flex-1" value={system} onChange={(event) => rememberSystem(event.target.value)}>
            {SYSTEMS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </span>
      </div>
      <label className="mt-2 flex min-h-11 items-center gap-3 leading-tight">
        <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
        I&apos;ve read the license and permissions above
      </label>
      {accepted && (
        <pre tabIndex={0} aria-label="Install command" className="command">
          <code className="select-all">{command}</code>
        </pre>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="btn btn-dark flex-1" disabled={!accepted} aria-describedby="install-note" onClick={copy}>
          {copied === "copied" ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          {copied === "copied" ? "Copied" : "Copy install command"}
        </button>
        {accepted ? (
          <a href={downloadUrl(pack)} download aria-label={`Download the .zip, ${formatSize(pack.bytes)}`} className="btn btn-dark">
            <Download size={18} aria-hidden="true" />
            .zip
          </a>
        ) : (
          <button type="button" className="btn btn-dark" disabled aria-label="Download the .zip" aria-describedby="install-note">
            <Download size={18} aria-hidden="true" />
            .zip
          </button>
        )}
      </div>
      <p id="install-note" role="status" className="mt-2 text-[0.95rem] leading-snug">
        {!accepted ? (
          "Tick the box to unlock both."
        ) : copied === "failed" ? (
          "Your browser blocked copying. Select the command and copy it yourself."
        ) : copied === "copied" ? (
          <>Paste it into {terminal} and press Enter. Then start your agent again.</>
        ) : (
          <>The command is for {terminal}. Further down is <a href="#remove" className="underline underline-offset-2">how to remove it</a>.</>
        )}
      </p>
    </>
  );
}
