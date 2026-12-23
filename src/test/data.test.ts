import { describe, expect, it } from "vitest";
import { LICENSES, PERMISSIONS, categoryInfo, platformInfo } from "@/data/reference";
import { skills } from "@/data/skills";
import { countOptions, filterSkills, NO_FILTERS, parseFilters, toQuery } from "@/lib/search";
import { describeAccess, installCommand, isVerified } from "@/lib/skill";

const names = (list: typeof skills) => list.map((s) => s.slug);

describe("mock data", () => {
  it("has unique slugs", () => expect(new Set(names(skills)).size).toBe(skills.length));

  it.each(skills)("$slug declares a license, a scope and a reason for all access", (skill) => {
    expect(LICENSES[skill.license]).toBeDefined();
    expect(categoryInfo(skill.category)).toBeDefined();
    expect(skill.worksWith.map(platformInfo).some((p) => p.kind === "model")).toBe(true);
    expect(skill.changelog.map((r) => r.date)).toEqual(skill.changelog.map((r) => r.date).toSorted().reverse());
    for (const permission of skill.permissions) {
      expect(permission.scope.length).toBeGreaterThan(0);
      expect(permission.reason).not.toBe("");
      // "Everything" is not a declaration.
      expect(permission.scope).not.toContain("*");
    }
    expect(new Set(skill.permissions.map((p) => p.id)).size).toBe(skill.permissions.length);
  });

  it("only features verified skills", () => {
    expect(skills.filter((s) => s.featured).every(isVerified)).toBe(true);
  });
});

describe("filters", () => {
  it("searches name, tag, publisher and platform, with every word required", () => {
    expect(names(filterSkills(skills, { ...NO_FILTERS, q: "lockfile" }))).toEqual(["dependency-diary"]);
    expect(names(filterSkills(skills, { ...NO_FILTERS, q: "  ACCESSIBILITY color " }))).toEqual(["contrast-keeper"]);
    expect(names(filterSkills(skills, { ...NO_FILTERS, q: "halden-works" })).sort()).toEqual([
      "flaky-test-finder",
      "incident-scribe",
      "plan-narrator",
    ]);
    expect(filterSkills(skills, { ...NO_FILTERS, q: "zzz" })).toEqual([]);
  });

  it("applies price and verified", () => {
    const paid = filterSkills(skills, { ...NO_FILTERS, price: "paid" });
    expect(paid.length).toBeGreaterThan(0);
    expect(paid.every((s) => s.price > 0)).toBe(true);
    expect(filterSkills(skills, { ...NO_FILTERS, price: "free" }).length).toBe(skills.length - paid.length);
    const verified = filterSkills(skills, { ...NO_FILTERS, verifiedOnly: true });
    expect(verified.length).toBeLessThan(skills.length);
    expect(verified.every((s) => s.author.verified && s.signedBy && s.scan.status === "passed")).toBe(true);
  });

  it("widens within a group and narrows across groups", () => {
    const f = { ...NO_FILTERS, categories: ["data" as const, "design" as const], worksWith: ["cursor" as const] };
    expect(names(filterSkills(skills, f)).sort()).toEqual(["contrast-keeper", "schema-sleuth"]);
  });

  it("shows counts that match what choosing the option gives", () => {
    const f = { ...NO_FILTERS, price: "free" as const, categories: ["code" as const] };
    const counts = countOptions(skills, f);
    for (const [id, count] of Object.entries(counts.worksWith)) {
      expect(filterSkills(skills, { ...f, worksWith: [id as never] }).length).toBe(count);
    }
    for (const [id, count] of Object.entries(counts.categories)) {
      expect(filterSkills(skills, { ...f, categories: [id as never] }).length).toBe(count);
    }
  });

  it("sorts", () => {
    expect(filterSkills(skills, NO_FILTERS)[0].slug).toBe("changelog-weaver");
    expect(filterSkills(skills, { ...NO_FILTERS, sort: "rating" })[0].slug).toBe("alt-text-bench");
    expect(filterSkills(skills, { ...NO_FILTERS, sort: "updated" })[0].slug).toBe("chart-picker");
    expect(filterSkills(skills, { ...NO_FILTERS, sort: "name" })[0].slug).toBe("alt-text-bench");
  });

  it("survives a round trip through the address and ignores junk", () => {
    const f = {
      q: "a & b",
      worksWith: ["codex-cli" as const, "gpt" as const],
      categories: ["code" as const],
      price: "paid" as const,
      verifiedOnly: true,
      sort: "name" as const,
    };
    expect(parseFilters(new URLSearchParams(toQuery(f)))).toEqual(f);
    expect(parseFilters(new URLSearchParams("works=toString,nope&price=7&sort=x&category="))).toEqual(NO_FILTERS);
  });
});

describe("wording", () => {
  it("describes access in the fixed order", () => {
    expect(describeAccess([])).toBe("Needs no access");
    expect(describeAccess(skills[0].permissions)).toBe("Reads files, writes files and runs commands");
    expect(PERMISSIONS).toHaveLength(6);
  });
  it("pins the version in the install command", () => {
    expect(installCommand(skills[0], "claude-code")).toBe(
      "skillyard install juniper-oakes/changelog-weaver@2.4.1 --agent claude-code",
    );
  });
});
