import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SkillDetail } from "@/components/skill-detail";
import { findSkill, skillMd, skills } from "@/data/skills";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => skills.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const skill = findSkill((await params).slug);
  return skill ? { title: skill.name, description: skill.summary } : {};
}

export default async function SkillPage({ params }: Props) {
  const skill = findSkill((await params).slug);
  if (!skill) notFound();
  return <SkillDetail skill={skill} skillMd={skillMd(skill.slug)} />;
}
