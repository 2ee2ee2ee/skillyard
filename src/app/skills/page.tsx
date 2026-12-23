import type { Metadata } from "next";
import { Suspense } from "react";
import { Directory } from "@/components/directory";
import { skills } from "@/data/skills";

export const metadata: Metadata = { title: "Browse skills" };

export default function SkillsPage() {
  return (
    <div className="wrap pt-6 sm:pt-10">
      {/* The filters come from the address, which is only known in the browser. */}
      <Suspense fallback={<h1 className="font-display text-3xl sm:text-5xl">Browse skills</h1>}>
        <Directory skills={skills} />
      </Suspense>
    </div>
  );
}
