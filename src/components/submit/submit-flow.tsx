"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type Draft, type Errors, emptyDraft, exampleDraft, validate } from "./draft";
import { DetailsStep, OwnershipStep, PermissionsStep, ReviewStep } from "./steps";

const STEPS = ["Details", "License and ownership", "Permissions", "Review"];
const REVIEW = STEPS.length - 1;

export function SubmitFlow() {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // After a step change, start at the top of the new step, not halfway down it.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, [step, sent]);

  // Leaving or reloading would lose what was typed, so let the browser ask first.
  const dirty = !sent && JSON.stringify(draft) !== JSON.stringify(emptyDraft());
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const goTo = (next: number) => {
    moved.current = true;
    setErrors({});
    setStep(next);
  };

  const update = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    // Clear the errors of the fields that just changed. They're checked again on Continue.
    setErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([id]) => !(id in change) && !("permissions" in change && id.includes("-"))),
      ),
    );
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = validate(step, draft);
    setErrors(found);
    const [first] = Object.keys(found);
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    if (step < REVIEW) return goTo(step + 1);
    moved.current = true;
    setSent(true); // Mock: a real build would upload the package here.
  };

  if (sent) {
    return (
      <div className="max-w-2xl">
        <h1 ref={heading} tabIndex={-1} className="font-display text-3xl outline-none sm:text-5xl">
          {draft.name.trim()} is ready for its checks
        </h1>
        <p className="mt-5 text-lg text-soft">
          This is where the prototype stops. Nothing was uploaded and the skill isn&apos;t listed. In the finished
          directory, these would come next:
        </p>
        <ol className="mt-6 list-decimal space-y-3 pl-6 marker:font-bold">
          <li>A script checks every file for undeclared network use, commands, password lookups and hidden text.</li>
          <li>Someone compares the files with the place you say they come from.</li>
          <li>The package gets a fingerprint, so nobody can change it without being noticed.</li>
          <li>The skill is listed, with the Verified badge.</li>
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/skills" className="btn btn-main">
            Browse skills
          </Link>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              setDraft(emptyDraft());
              setSent(false);
              goTo(0);
            }}
          >
            Submit another skill
          </button>
        </div>
      </div>
    );
  }

  const props = { draft, errors, update };

  return (
    <>
      <h1 className="font-display text-3xl sm:text-5xl">Submit a skill</h1>
      <p className="mt-3 max-w-[62ch] text-soft">This form is a demo of how submitting will work. Nothing you enter is sent or kept.</p>
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[14.5rem_minmax(0,46rem)] lg:gap-14">
        <ol className="flex gap-2 lg:flex-col lg:gap-1" aria-label="Steps">
          {STEPS.map((label, index) => (
            <li key={label} aria-current={index === step ? "step" : undefined} className="flex flex-1 items-center gap-3 lg:min-h-11">
              <span
                className={`flex h-8 w-full items-center justify-center rounded-[3px] font-bold lg:w-8 lg:shrink-0 ${
                  index === step
                    ? "bg-label text-label-ink"
                    : index < step
                      ? "bg-raised text-ok"
                      : "border border-line text-soft"
                }`}
              >
                {index < step ? <Check size={17} aria-hidden="true" /> : index + 1}
              </span>
              <span className={`sr-only lg:not-sr-only ${index === step ? "lg:font-bold" : "lg:text-soft"}`}>
                {label}
                {index < step && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          ))}
        </ol>

        <form onSubmit={submit} noValidate className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 ref={heading} tabIndex={-1} className="font-display text-2xl outline-none">
              {STEPS[step]}
            </h2>
            {step === 0 && (
              <button
                type="button"
                className="text-link py-2"
                onClick={() => {
                  setDraft(exampleDraft());
                  setErrors({});
                }}
              >
                Fill in an example
              </button>
            )}
          </div>

          {Object.keys(errors).length > 0 && (
            <p role="alert" className="font-semibold text-alert">
              {Object.keys(errors).length === 1
                ? "One answer needs attention."
                : `${Object.keys(errors).length} answers need attention.`}
            </p>
          )}

          {step === 0 && <DetailsStep {...props} />}
          {step === 1 && <OwnershipStep {...props} />}
          {step === 2 && <PermissionsStep {...props} />}
          {step === REVIEW && <ReviewStep draft={draft} goTo={goTo} />}

          <div className="flex flex-wrap gap-3 border-t border-line pt-6">
            {step > 0 && (
              <button type="button" className="btn btn-quiet" onClick={() => goTo(step - 1)}>
                Back
              </button>
            )}
            <button type="submit" className="btn btn-main">
              {step === REVIEW ? "Submit skill" : "Continue"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
