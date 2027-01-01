import { RemoveSkill } from "@/components/remove-skill";
import { agentInfo } from "@/data/reference";
import { agentStatus, findPermission } from "@/lib/skill";
import type { PermissionId, Skill } from "@/lib/types";

/** What people who don't write code ask first. The yellow label has the same facts in full. */
const WORRIES: { ask: string; ids: PermissionId[]; yes: string; no: string }[] = [
  { ask: "Does it open my files?", ids: ["read"], yes: "Yes, these:", no: "No. It works with what you type." },
  { ask: "Does it change my files?", ids: ["write"], yes: "Yes, it writes these:", no: "No." },
  { ask: "Does it use the internet?", ids: ["network"], yes: "Yes, it contacts:", no: "No. Your agent itself still talks to its own service." },
  { ask: "Does it run programs?", ids: ["shell", "browser"], yes: "Yes, on your computer:", no: "No." },
  { ask: "Does it want my passwords?", ids: ["secrets"], yes: "Yes, it reads:", no: "No, it doesn't ask for any." },
];

/** So that the list of agents before it never reads as a list of agents it was tried in. */
function howTested(skill: Skill) {
  const named = (status: string) => skill.installsIn.filter((id) => agentStatus(skill, id).status === status).map((id) => agentInfo(id).label);
  const [tested, partly] = [named("tested"), named("partly")];
  if (tested.length + partly.length === 0) return "It hasn't been tested in any of them yet.";
  const parts = [tested.length && `tested in ${tested.join(" and ")}`, partly.length && `partly tested in ${partly.join(" and ")}`].filter(Boolean);
  return `It has been ${parts.join(" and ")}${tested.length + partly.length < skill.installsIn.length ? ", and not in the others" : ""}.`;
}

export function PlainWords({ skill }: { skill: Skill }) {
  const python = skill.needs?.includes("Python");
  return (
    <section aria-labelledby="plain" className="prose">
      <h2 id="plain" className="font-display mb-4 text-2xl">
        In plain words
      </h2>
      <p>{skill.plain}</p>
      <dl>
        {WORRIES.map(({ ask, ids, yes, no }) => {
          const scope = ids.flatMap((id) => findPermission(skill.permissions, id)?.scope ?? []);
          return (
            <div key={ask} className="grid gap-x-6 border-t border-line py-2 sm:grid-cols-[14rem_minmax(0,1fr)]">
              <dt className="font-semibold">{ask}</dt>
              <dd className="text-soft [overflow-wrap:anywhere]">{scope.length ? `${yes} ${[...new Set(scope)].join(", ")}.` : no}</dd>
            </div>
          );
        })}
      </dl>
      <h3>How to start</h3>
      <ol className="list-decimal space-y-1.5 pl-5 marker:font-bold">
        <li>
          Have an AI agent on your computer: {skill.installsIn.map((id) => agentInfo(id).label).join(", ")}. {howTested(skill)} A skill is a
          folder of instructions that the agent reads. On its own it does nothing.
        </li>
        {skill.needs && (
          <li>
            Have what it needs: {skill.needs}.
            {python && " Python is a free program from python.org. On Windows it is often called python or py, not python3, so tell your agent if it can't find it."}
          </li>
        )}
        <li>Read the yellow label, tick the box and copy the command. Paste it into Terminal, or PowerShell on Windows, and press Enter.</li>
        <li>Start your agent again and ask: &ldquo;{skill.prompt}&rdquo;</li>
      </ol>
      {skill.package && <RemoveSkill skill={skill} />}
    </section>
  );
}
