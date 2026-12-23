"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

/** Copies text and says so. If the browser refuses, it says that too. */
export function useCopy(text: string) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => setState("idle"), [text]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return { state, copy };
}

/** A prompt to try, with a button that copies it. */
export function PromptBlock({ prompt }: { prompt: string }) {
  const { state, copy } = useCopy(prompt);
  return (
    <div className="prompt">
      <p className="select-all">{prompt}</p>
      <button type="button" onClick={copy} className="text-link mt-2 inline-flex items-center gap-2 py-1.5 font-semibold">
        {state === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
        {state === "copied" ? "Copied" : "Copy prompt"}
      </button>
      <span role="status" className="block text-sm">
        {state === "failed" && "Your browser blocked copying. Select the text and copy it yourself."}
      </span>
    </div>
  );
}
