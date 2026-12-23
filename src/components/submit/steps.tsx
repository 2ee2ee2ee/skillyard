import { SkillCard } from "@/components/skill-card";
import { SkillLabel } from "@/components/skill-label";
import { CATEGORIES, LICENSES, PERMISSIONS, PLATFORMS } from "@/data/reference";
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
          {PLATFORMS.map((platform, index) => (
            <Tick
              key={platform.id}
              id={index === 0 ? "worksWith" : `works-${platform.id}`}
              checked={draft.worksWith.includes(platform.id)}
              onChange={(checked) =>
                update({
                  worksWith: checked
                    ? [...draft.worksWith, platform.id]
                    : draft.worksWith.filter((id) => id !== platform.id),
                })
              }
            >
              {platform.label}
            </Tick>
          ))}
        </div>
        <ErrorText id="worksWith" errors={errors} />
      </fieldset>

      <fieldset>
        <legend className="mb-1 font-bold">Price</legend>
        <div className="flex gap-8">
          <Tick id="price-free" type="radio" name="paid" checked={!draft.paid} onChange={() => update({ paid: false })}>
            Free
          </Tick>
          <Tick id="price-paid" type="radio" name="paid" checked={draft.paid} onChange={() => update({ paid: true })}>
            Paid
          </Tick>
        </div>
        {draft.paid && (
          <div className="mt-2 max-w-48">
            <Field id="price" label="Price in US dollars" errors={errors}>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={999}
                className="field"
                value={draft.price}
                onChange={(event) => update({ price: event.target.value })}
                {...invalid("price", errors)}
              />
            </Field>
          </div>
        )}
      </fieldset>

      <Field
        id="file"
        label="Package"
        hint="A .zip file up to 20 MB. This prototype only notes its name and size, and doesn't upload it."
        errors={errors}
      >
        <input
          type="file"
          accept=".zip,application/zip"
          className="field file:mr-3 file:rounded file:border-0 file:bg-raised file:px-3 file:py-1 file:text-ink"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) update({ file: { name: file.name, size: file.size } });
          }}
          {...invalid("file", errors)}
        />
        {draft.file && (
          <p className="mt-1.5">
            Using {draft.file.name} ({Math.max(1, Math.round(draft.file.size / 1024)).toLocaleString("en-CA")} KB)
          </p>
        )}
      </Field>
    </>
  );
}

export function OwnershipStep({ draft, errors, update }: StepProps) {
  return (
    <>
      <Field id="license" label="License" errors={errors}>
        <select
          className="field"
          value={draft.license}
          onChange={(event) => update({ license: event.target.value as LicenseId })}
          {...invalid("license", errors)}
        >
          <option value="" disabled>
            Choose one
          </option>
          {Object.entries(LICENSES).map(([id, license]) => (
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
            value={draft.sources}
            onChange={(event) => update({ sources: event.target.value })}
            {...invalid("sources", errors)}
          />
        </Field>
      )}
      <div className="border-t border-line pt-4">
        <Tick id="ownsRights" checked={draft.ownsRights} onChange={(ownsRights) => update({ ownsRights })} errors={errors}>
          I own this skill or have permission to publish it under this license, and it contains no copied proprietary text
          or code.
        </Tick>
      </div>
    </>
  );
}

export function PermissionsStep({ draft, errors, update }: StepProps) {
  // A changed answer needs a fresh confirmation.
  const change = (id: keyof Draft["permissions"], patch: Partial<DraftPermission>) =>
    update({
      permissions: { ...draft.permissions, [id]: { ...draft.permissions[id], ...patch } },
      permissionsComplete: false,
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
      <Tick
        id="permissionsComplete"
        checked={draft.permissionsComplete}
        onChange={(permissionsComplete) => update({ permissionsComplete })}
        errors={errors}
      >
        This list is complete. The skill makes no hidden network calls and doesn&apos;t collect credentials.
      </Tick>
    </>
  );
}

export function ReviewStep({ draft, goTo }: { draft: Draft; goTo: (step: number) => void }) {
  const skill = toSkill(draft);
  return (
    <>
      <p className="text-soft">This is what people will see. The badge and ratings stay empty until your skill earns them.</p>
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
    </>
  );
}
