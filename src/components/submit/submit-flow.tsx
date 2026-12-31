"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SUBMISSIONS_URL } from "@/data/reference";
import { type Draft, type Errors, emptyDraft, exampleDraft, submissionAddress, validate } from "./draft";
import { DetailsStep, OwnershipStep, PermissionsStep, ReviewStep } from "./steps";

const STEPS = ["Details", "License and ownership", "Permissions", "Review"];
const REVIEW = STEPS.length - 1;

export function SubmitFlow() {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [opened, setOpened] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // After a step change, start at the top of the new step, not halfway down it.
  useEffect(() => {
    if (!moved.current) return;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, [step, opened]);

  // Leaving or reloading would lose what was typed, so let the browser ask first.
  const dirty = JSON.stringify(draft) !== JSON.stringify(emptyDraft());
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
    // Called straight from the press, so browsers let the new tab open. If one doesn't, the next page has a link.
    window.open(submissionAddress(draft), "_blank", "noopener,noreferrer");
    moved.current = true;
    setOpened(true);
  };

  if (opened) {
    return (
      <div className="max-w-2xl">
        <h1 ref={heading} tabIndex={-1} className="font-display text-3xl outline-none sm:text-5xl">
          Finish on GitHub
        </h1>
        <p className="mt-5 text-lg">
          GitHub opened in a new tab with your answers. Nothing is sent until you tick the two boxes there and press Create.
        </p>
        <h2 className="mt-8 text-xl">What happens after that</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-6 marker:font-bold">
          <li>A script reads the files behind your link, without running them, and answers under your issue, usually within a few minutes.</li>
          <li>If something needs fixing, the answer says what. Fix it, comment <code>/check</code>, and it looks again.</li>
          <li>When the checks pass, a person reads the skill and decides whether to list it. The decision appears under the same issue.</li>
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={submissionAddress(draft)} target="_blank" rel="noreferrer" className="btn btn-main">
            Open GitHub again
          </a>
          <button type="button" className="btn btn-quiet" onClick={() => setOpened(false)}>
            Back to my answers
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              setDraft(emptyDraft());
              setOpened(false);
              goTo(0);
            }}
          >
            Submit another skill
          </button>
        </div>
        <p className="mt-6">
          <a href={SUBMISSIONS_URL} className="text-link">
            See all submissions
          </a>
        </p>
      </div>
    );
  }

  const props = { draft, errors, update };

  return (
    <>
      <h1 className="font-display text-3xl sm:text-5xl">Submit a skill</h1>
      <p className="mt-3 max-w-[62ch] text-soft">Anyone can. A script checks the files, and a person decides what is listed. You need the skill in a public GitHub repository and a GitHub account to send it. Nothing leaves this page before the last step.</p>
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
          {step === REVIEW && <ReviewStep draft={draft} errors={errors} goTo={goTo} />}

          <div className="flex flex-wrap gap-3 border-t border-line pt-6">
            {step > 0 && (
              <button type="button" className="btn btn-quiet" onClick={() => goTo(step - 1)}>
                Back
              </button>
            )}
            <button type="submit" className="btn btn-main">
              {step === REVIEW ? "Continue on GitHub" : "Continue"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
