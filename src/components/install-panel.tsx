"use client";

import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import { useCopy } from "@/components/copy-block";
import { AGENTS } from "@/data/reference";
import { type System, SYSTEMS, rememberAgent, rememberSystem, useAgent, useSystem } from "@/lib/remembered";
import { backupPlaceOf, downloadUrl, findPermission, formatSize, installCommand, placeOf } from "@/lib/skill";
import type { AgentId, Package, Skill } from "@/lib/types";

/**
 * Sits under the license and permissions on the skill's label. The buttons are always there, so it is
 * clear where installing happens. They stay gray, and the command and the download link stay off the
 * page, until the reader confirms they have read both.
 */
export function InstallPanel({ skill, pack }: { skill: Skill; pack: Package }) {
  const agents = AGENTS.filter((agent) => skill.installsIn.includes(agent.id));
  const remembered = useAgent();
  // Start with the agent chosen last time, if this skill works with it.
  const agent = (agents.find((option) => option.id === remembered) ?? agents[0]).id;
  const system = useSystem();
  const terminal = SYSTEMS.find((option) => option.id === system)!.terminal;
  const [accepted, setAccepted] = useState(false);
  const command = installCommand(pack, skill.slug, agent, system);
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
      <InstallPreview skill={skill} pack={pack} agent={agent} system={system} />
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

/** What the command will do, in view before it can be copied. The short answer first, the steps behind it. */
function InstallPreview({ skill, pack, agent, system }: { skill: Skill; pack: Package; agent: AgentId; system: System }) {
  const place = (path: string) => (system === "windows" ? path.replace(/^~/, "$HOME") : path);
  return (
    <div className="mt-3 border-y border-label-line py-2.5 text-[0.95rem] leading-snug">
      <p>
        Adds {pack.files.length} files in <code className="scope inline">{place(placeOf(skill.slug, agent))}</code>. If you already have this
        skill, your copy is kept as a backup.
      </p>
      <details className="mt-1.5">
        <summary className="cursor-pointer py-1 font-bold">What the command does</summary>
        <ol tabIndex={0} aria-label="Steps of the command" className="mt-1 list-decimal space-y-1.5 pl-5 lg:max-h-44 lg:overflow-y-auto">
          <li>
            Downloads {formatSize(pack.bytes)} from {new URL(downloadUrl(pack)).host}. It contacts nobody else.
          </li>
          <li>Compares the fingerprint. If it&apos;s wrong, it stops and your computer stays as it was.</li>
          <li>
            Unpacks {pack.files.map((file) => file.path).join(", ")}. It runs none of them.
            {findPermission(skill.permissions, "shell") && " Your agent may run commands later, as listed above."}
          </li>
          <li>
            Moves a copy you already have to <code className="scope inline">{place(backupPlaceOf(skill.slug, agent))}</code>, with any change
            you made in it. Nothing is overwritten or mixed.
          </li>
          <li>Puts the new files in place. If that fails, your old copy goes back.</li>
        </ol>
        <p className="mt-1.5">
          Further down is how to <a href="#remove" className="underline underline-offset-2">remove it or get the old copy back</a>.
        </p>
      </details>
    </div>
  );
}
