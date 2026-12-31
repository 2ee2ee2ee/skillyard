"use client";

import { Check, Copy, Flag, X } from "lucide-react";
import { useRef, useState } from "react";
import { useCopy } from "@/components/copy-block";
import { PRIVATE_REPORTS, PRIVATE_REPORT_URL, REPO_URL } from "@/data/reference";
import { issueAddress } from "@/lib/intake.mjs";
import type { Skill } from "@/lib/types";

const OTHER = "Something else";
const REASONS: { label: string; /** Better told in private first. */ security?: boolean }[] = [
  { label: "It does something it didn't declare", security: true },
  { label: "It looks like malware or takes credentials", security: true },
  { label: "It copies someone else's work" },
  { label: "The description is misleading" },
  { label: OTHER },
];

/** The site has no server, so a report opens on GitHub, filled in, and the person sends it from their own account. */
export function ReportButton({ skill, privateRoute = PRIVATE_REPORTS }: { skill: Skill; privateRoute?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<"reason" | "details" | null>(null);
  const [opened, setOpened] = useState(false);

  const which = `${skill.name} ${skill.version}`;
  const inPrivate = privateRoute && Boolean(REASONS.find((option) => option.label === reason)?.security);
  const address = inPrivate
    ? PRIVATE_REPORT_URL
    : issueAddress(REPO_URL, "report-skill.yml", `Report: ${which}`, { skill: which, reason: reason ?? "", details: details.trim() });
  // GitHub's private form can't be filled in from here, so the text goes along on the clipboard.
  const { state: copied, copy } = useCopy([which, reason, details.trim()].filter(Boolean).join("\n\n"));

  const open = () => {
    setReason(null);
    setDetails("");
    setError(null);
    setOpened(false);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!reason) return setError("reason");
    if (reason === OTHER && !details.trim()) return setError("details");
    setError(null);
    setOpened(true);
    if (!inPrivate) window.open(address, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <button type="button" className="btn btn-quiet" onClick={open}>
        <Flag size={17} aria-hidden="true" />
        Report this skill
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="report-title"
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-lg bg-panel p-5 text-ink sm:p-7"
        onClick={(event) => event.target === dialog.current && close()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="report-title" className="text-xl">
            {opened ? "Finish on GitHub" : `Report ${skill.name}`}
          </h2>
          <button type="button" aria-label="Close" className="-mt-2 -mr-2 rounded-md p-2.5 hover:bg-raised" onClick={close}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {opened ? (
          <div role="status">
            <p className="mt-3">
              {inPrivate
                ? "This kind of report goes to the site's owner in private. Copy your text, open GitHub and paste it there. Nothing is sent until you send it there."
                : "GitHub opened in a new tab with your report. Nothing is sent until you press Create there. The answer comes under the same issue."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {inPrivate && (
                <button type="button" className="btn btn-quiet" onClick={copy}>
                  {copied === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
                  {copied === "copied" ? "Copied" : "Copy my text"}
                </button>
              )}
              <a href={address} target="_blank" rel="noreferrer" className="btn btn-main">
                {inPrivate ? "Open the private form" : "Open GitHub again"}
              </a>
              <button type="button" className="btn btn-quiet" onClick={close}>
                Done
              </button>
            </div>
            {copied === "failed" && <p className="mt-3 text-alert">Your browser blocked copying. Go back and copy your text yourself.</p>}
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="mt-2 text-soft">
              {inPrivate
                ? "You send it on GitHub, from your own account. Only the site's owner can read it."
                : "You send it on GitHub, from your own account, and it is public. Leave out passwords, keys and anything private."}
            </p>
            <fieldset className="mt-4" aria-describedby={error === "reason" ? "reason-error" : undefined}>
              <legend className="mb-1 font-bold">What&apos;s wrong?</legend>
              {REASONS.map(({ label }) => (
                <label key={label} className="flex min-h-11 items-center gap-3">
                  <input
                    type="radio"
                    name="reason"
                    checked={reason === label}
                    onChange={() => {
                      setReason(label);
                      setError(null);
                    }}
                  />
                  {label}
                </label>
              ))}
              {error === "reason" && (
                <p id="reason-error" role="alert" className="mt-1 text-alert">
                  Choose what&apos;s wrong.
                </p>
              )}
            </fieldset>
            <label htmlFor="report-details" className="mt-4 mb-1 block font-bold">
              Details{reason !== OTHER && <span className="font-normal text-soft"> (optional)</span>}
            </label>
            <textarea
              id="report-details"
              rows={4}
              className="field"
              maxLength={600}
              value={details}
              aria-invalid={error === "details"}
              aria-describedby={error === "details" ? "details-error" : undefined}
              onChange={(event) => {
                setDetails(event.target.value);
                setError(null);
              }}
            />
            {error === "details" && (
              <p id="details-error" role="alert" className="mt-1 text-alert">
                Say what happened, so a reviewer knows where to look.
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="submit" className="btn btn-main">
                {inPrivate ? "Continue" : "Continue on GitHub"}
              </button>
              <button type="button" className="btn btn-quiet" onClick={close}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
