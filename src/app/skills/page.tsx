import type { Metadata } from "next";
import { Suspense } from "react";
import { Directory } from "@/components/directory";
import { skills } from "@/data/skills";

export const metadata: Metadata = { title: "Browse skills" };

export default function SkillsPage() {
  return (
    <div className="wrap pt-8 sm:pt-12">
      <h1 className="text-3xl sm:text-4xl">Browse skills</h1>
      {/* The filters come from the address, which is only known in the browser. */}
      <Suspense fallback={<p className="mt-6 text-soft">Loading skills</p>}>
        <Directory skills={skills} />
      </Suspense>
    </div>
  );
}
