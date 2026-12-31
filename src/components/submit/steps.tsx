import { SkillCard } from "@/components/skill-card";
import { SkillLabel } from "@/components/skill-label";
import { AGENTS, CATEGORIES, LICENSES, PERMISSIONS } from "@/data/reference";
import { DECLARATIONS } from "@/lib/intake.mjs";
import type { CategoryId, LicenseId } from "@/lib/types";
import { type Draft, type DraftPermission, type Errors, toSkill } from "./draft";
import { ErrorText, Field, Tick, invalid } from "./fields";

export interface StepProps {
  draft: Draft;
  errors: Errors;
  update: (change: Partial<Draft>) => void;
}

export function DetailsStep({ draft, errors, update }: StepProps) {
  return (
    <>
      <Field
        id="link"
        label="Link to the skill on GitHub"
        hint="The folder with SKILL.md in it, in a public repository, for example https://github.com/you/skills/tree/main/tide-table"
        errors={errors}
      >
        <input
          type="url"
          className="field"
          maxLength={400}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={draft.link}
          onChange={(event) => update({ link: event.target.value })}
          {...invalid("link", errors)}
        />
      </Field>
      <Field id="name" label="Skill name" errors={errors}>
        <input
          className="field"
          maxLength={40}
          value={draft.name}
          onChange={(event) => update({ name: event.target.value })}
          {...invalid("name", errors)}
        />
      </Field>
      <Field id="publisher" label="Publisher" hint="You or your company, as it should appear on the listing." errors={errors}>
        <input
          className="field"
          maxLength={40}
          value={draft.publisher}
          onChange={(event) => update({ publisher: event.target.value })}
          {...invalid("publisher", errors)}
        />
      </Field>
      <Field id="summary" label="Description" hint={`One sentence. ${120 - draft.summary.length} characters left.`} errors={errors}>
        <textarea
          rows={2}
          className="field"
          maxLength={120}
          value={draft.summary}
          onChange={(event) => update({ summary: event.target.value })}
          {...invalid("summary", errors)}
        />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="category" label="Category" errors={errors}>
          <select
            className="field"
            value={draft.category}
            onChange={(event) => update({ category: event.target.value as CategoryId })}
            {...invalid("category", errors)}
          >
            <option value="" disabled>
              Choose one
            </option>
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="version" label="Version" errors={errors}>
          <input
            className="field"
            maxLength={14}
            value={draft.version}
            onChange={(event) => update({ version: event.target.value })}
            {...invalid("version", errors)}
          />
        </Field>
      </div>
      <Field id="tags" label="Tags (optional)" hint="Separate them with commas." errors={errors}>
        <input
          className="field"
          maxLength={80}
          value={draft.tags}
          onChange={(event) => update({ tags: event.target.value })}
          {...invalid("tags", errors)}
        />
      </Field>

      <fieldset>
        <legend className="mb-1 font-bold">Works with</legend>
        <div className="grid grid-cols-2 gap-x-4 sm:grid-cols-4">
          {AGENTS.map((agent, index) => (
            <Tick
              key={agent.id}
              id={index === 0 ? "worksWith" : `works-${agent.id}`}
              checked={draft.worksWith.includes(agent.id)}
              onChange={(checked) =>
                update({
                  worksWith: checked
                    ? [...draft.worksWith, agent.id]
                    : draft.worksWith.filter((id) => id !== agent.id),
                })
              }
            >
              {agent.label}
            </Tick>
          ))}
        </div>
        <ErrorText id="worksWith" errors={errors} />
      </fieldset>
    </>
  );
}

export function OwnershipStep({ draft, errors, update }: StepProps) {
  return (
    <>
      <Field
        id="license"
        label="License"
        hint="Its full text has to be in the skill's folder or at the top of the repository."
        errors={errors}
      >
        <select
          className="field"
          value={draft.license}
          onChange={(event) => update({ license: event.target.value as LicenseId })}
          {...invalid("license", errors)}
        >
          <option value="" disabled>
            Choose one
          </option>
          {Object.entries(LICENSES).filter(([id]) => id !== "Commercial").map(([id, license]) => (
            <option key={id} value={id}>
              {license.name[0].toUpperCase() + license.name.slice(1)}
            </option>
          ))}
        </select>
        {draft.license && <p className="mt-1.5 text-soft">{LICENSES[draft.license].summary}</p>}
      </Field>
      <Field id="holder" label="Copyright holder" errors={errors}>
        <input
          className="field"
          maxLength={80}
          value={draft.holder}
          onChange={(event) => update({ holder: event.target.value })}
          {...invalid("holder", errors)}
        />
      </Field>
      <fieldset>
        <legend className="mb-1 font-bold">Where does the content come from?</legend>
        <Tick id="origin" type="radio" name="origin" checked={draft.origin === "own"} onChange={() => update({ origin: "own" })}>
          All of it is original work by the copyright holder
        </Tick>
        <Tick id="origin-mixed" type="radio" name="origin" checked={draft.origin === "mixed"} onChange={() => update({ origin: "mixed" })}>
          It includes other people&apos;s work, used under a license that allows it
        </Tick>
        <ErrorText id="origin" errors={errors} />
      </fieldset>
      {draft.origin === "mixed" && (
        <Field id="sources" label="Sources" hint="Name each one, with its license." errors={errors}>
          <textarea
            rows={3}
            className="field"
            maxLength={600}
            value={draft.sources}
            onChange={(event) => update({ sources: event.target.value })}
            {...invalid("sources", errors)}
          />
        </Field>
      )}
    </>
  );
}

export function PermissionsStep({ draft, errors, update }: StepProps) {
  const change = (id: keyof Draft["permissions"], patch: Partial<DraftPermission>) =>
    update({
      permissions: { ...draft.permissions, [id]: { ...draft.permissions[id], ...patch } },
    });

  return (
    <>
      <p className="text-soft">
        Tick everything your skill can reach. People see this list before they can install. If it needs nothing, leave
        them all clear.
      </p>
      <div className="divide-y divide-line border-y border-line">
        {PERMISSIONS.map(({ id, label, scopeLabel, scopeHint }) => {
          const value = draft.permissions[id];
          return (
            <div key={id} className="py-2">
              <Tick id={id} checked={value.on} onChange={(on) => change(id, { on })}>
                <span className="font-bold">{label}</span>
              </Tick>
              {value.on && (
                <div className="grid gap-4 pt-1 pb-4 pl-8">
                  <Field id={`${id}-scope`} label={scopeLabel} hint={`Separate with commas, for example ${scopeHint}`} errors={errors}>
                    <input
                      className="field"
                      maxLength={200}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={value.scope}
                      onChange={(event) => change(id, { scope: event.target.value })}
                      {...invalid(`${id}-scope`, errors)}
                    />
                  </Field>
                  <Field id={`${id}-reason`} label="Why it needs this" errors={errors}>
                    <input
                      className="field"
                      maxLength={140}
                      value={value.reason}
                      onChange={(event) => change(id, { reason: event.target.value })}
                      {...invalid(`${id}-reason`, errors)}
                    />
                  </Field>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

export function ReviewStep({ draft, errors, goTo }: { draft: Draft; errors: Errors; goTo: (step: number) => void }) {
  const skill = toSkill(draft);
  return (
    <>
      <p className="text-soft">This is what people will see. It says &ldquo;Not checked yet&rdquo; because the check comes after you send it.</p>
      <div className="grid items-start gap-5 md:grid-cols-2">
        <SkillCard skill={skill} preview />
        <SkillLabel
          title={<h3 className="text-xl">What it can touch</h3>}
          subtitle={`Copyright ${draft.holder.trim()}`}
          license={skill.license}
          permissions={skill.permissions}
          detailed
        />
      </div>
      {draft.origin === "mixed" && (
        <div>
          <h3 className="font-bold">Sources</h3>
          <p className="whitespace-pre-line text-soft">{draft.sources.trim()}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        {["Change details", "Change license", "Change permissions"].map((label, step) => (
          <button key={label} type="button" className="text-link py-2" onClick={() => goTo(step)}>
            {label}
          </button>
        ))}
      </div>
      <div className="border-t border-line pt-4">
        <h3 className="font-bold">Sending it</h3>
        <p className="mt-1">
          The next button opens GitHub with these answers filled in. You need a GitHub account, and what you send is
          public, with your GitHub name on it. GitHub asks you to confirm two things:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-soft marker:text-edge">
          {DECLARATIONS.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
        <ErrorText id="tooLong" errors={errors} />
      </div>
    </>
  );
}
