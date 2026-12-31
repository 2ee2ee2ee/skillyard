"use client";

import { Flag, X } from "lucide-react";
import { useRef, useState } from "react";

const REASONS = [
  "It does something it didn't declare",
  "It looks like malware or takes credentials",
  "It copies someone else's work",
  "The description is misleading",
  "Something else",
];

export function ReportButton({ skillName }: { skillName: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<"reason" | "details" | null>(null);
  const [done, setDone] = useState(false);

  const open = () => {
    setReason(null);
    setDetails("");
    setError(null);
    setDone(false);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!reason) return setError("reason");
    if (reason === "Something else" && !details.trim()) return setError("details");
    setError(null);
    setDone(true); // Mock: a real build would post the report here.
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
            {done ? "Report recorded" : `Report ${skillName}`}
          </h2>
          <button type="button" aria-label="Close" className="-mt-2 -mr-2 rounded-md p-2.5 hover:bg-raised" onClick={close}>
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {done ? (
          <div role="status">
            <p className="mt-3">
              In the finished directory a reviewer would look at this and could pause installs while they check. This is a
              prototype, so your report wasn&apos;t sent to anyone.
            </p>
            <button type="button" className="btn btn-main mt-5" onClick={close}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="mt-2 text-soft">This form is a demo. Nobody receives what you write here.</p>
            <fieldset className="mt-4" aria-describedby={error === "reason" ? "reason-error" : undefined}>
              <legend className="mb-1 font-bold">What&apos;s wrong?</legend>
              {REASONS.map((option) => (
                <label key={option} className="flex min-h-11 items-center gap-3">
                  <input
                    type="radio"
                    name="reason"
                    checked={reason === option}
                    onChange={() => {
                      setReason(option);
                      setError(null);
                    }}
                  />
                  {option}
                </label>
              ))}
              {error === "reason" && (
                <p id="reason-error" role="alert" className="mt-1 text-alert">
                  Choose what&apos;s wrong.
                </p>
              )}
            </fieldset>
            <label htmlFor="report-details" className="mt-4 mb-1 block font-bold">
              Details{reason !== "Something else" && <span className="font-normal text-soft"> (optional)</span>}
            </label>
            <textarea
              id="report-details"
              rows={4}
              className="field"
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
                Send report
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
