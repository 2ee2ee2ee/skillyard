import type { Metadata } from "next";
import { SubmitFlow } from "@/components/submit/submit-flow";

export const metadata: Metadata = { title: "Submit a skill" };

export default function SubmitPage() {
  return (
    <div className="wrap pt-8 sm:pt-12">
      <SubmitFlow />
    </div>
  );
}
