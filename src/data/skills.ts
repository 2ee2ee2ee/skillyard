import packages from "@/data/packages.json";
import { AGENTS, REPO_URL } from "@/data/reference";
import type { Author, Package, Skill } from "@/lib/types";
import listing from "../../skills/listing.json";

/*
 * Every skill here is real. Its files are in skills/, its description in skills/listing.json, and what the
 * checks found in packages.json, which `npm run pack-skills` writes. Nothing is typed in by hand here, so a
 * listing can't show a result that no check gave.
 */

const publishers: Record<string, Author> = {
  skillyard: { handle: "skillyard", name: "Skillyard", url: `${REPO_URL}/tree/main/skills` },
  anthropic: { handle: "anthropic", name: "Anthropic", url: "https://github.com/anthropics/skills" },
  superpowers: { handle: "obra", name: "Jesse Vincent", url: "https://github.com/obra/superpowers" },
};

const packed = packages as Record<string, Package & { skillMd: string }>;

function packageOf(slug: string): Package | null {
  if (!Object.hasOwn(packed, slug)) return null;
  const { skillMd: _, ...rest } = packed[slug];
  return rest;
}

export const skills: Skill[] = listing.map(({ publisher, permissions, ...item }) => ({
  ...item,
  author: publishers[publisher],
  origin: publisher === "skillyard" ? "original" : "copied",
  permissions: permissions as Skill["permissions"],
  category: item.category as Skill["category"],
  license: item.license as Skill["license"],
  price: 0,
  // All of them follow the open SKILL.md format, which all of these agents read.
  worksWith: AGENTS.map((agent) => agent.id),
  package: packageOf(item.slug),
}));

/** The SKILL.md of a skill, word for word. Kept off the skill itself, so lists don't carry it to the browser. */
export const skillMd = (slug: string) => packed[slug]?.skillMd ?? "";

export const findSkill = (slug: string) => skills.find((skill) => skill.slug === slug);
