import { INKS, PRINTS } from "@/art/prints";
import { categoryInfo } from "@/data/reference";
import type { Skill } from "@/lib/types";

type PrintName = keyof typeof PRINTS;

/**
 * A linocut on colored paper. The spot colors sit slightly off the dark key block, the way
 * they do when a sheet goes through the press twice.
 */
export function Print({ name, paper, className = "" }: { name: PrintName; paper: string; className?: string }) {
  const { marks, pieces } = PRINTS[name];
  return (
    <svg
      viewBox="-12 -12 144 144"
      aria-hidden="true"
      className={`block h-full w-full ${className}`}
      style={{ background: paper }}
    >
      <path d={marks} fill={INKS.k} opacity=".24" transform="translate(-12 -12) scale(1.2)" />
      <Pieces list={pieces} />
    </svg>
  );
}

type Piece = (typeof PRINTS)[PrintName]["pieces"][number];

/** Pieces that belong to the same moving part share a group. See .act in globals.css. */
function Pieces({ list }: { list: Piece[] }) {
  const groups: { act?: string; pieces: Piece[] }[] = [];
  for (const piece of list) {
    const last = groups.at(-1);
    if (last && last.act === piece[2]) last.pieces.push(piece);
    else groups.push({ act: piece[2], pieces: [piece] });
  }
  return groups.map(({ act, pieces }, index) => {
    const paths = pieces.map(([ink, d], i) => (
      <path key={i} d={d} fill={INKS[ink]} transform={ink === "k" ? undefined : "translate(1 -.8)"} />
    ));
    return (
      <g key={index} className={act && `act ${act}`}>
        {paths}
      </g>
    );
  });
}

/** A picture with no paper behind it. */
export function CutOut({ name, className = "" }: { name: PrintName; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
      {PRINTS[name].pieces.map(([ink, d], index) => (
        <path key={index} d={d} fill={INKS[ink]} transform={ink === "k" ? undefined : "translate(1 -.8)"} />
      ))}
    </svg>
  );
}

/** A skill that has just been submitted has no print of its own yet. */
export function SkillPrint({ skill, className }: { skill: Pick<Skill, "slug" | "category">; className?: string }) {
  const name = Object.hasOwn(PRINTS, skill.slug) ? (skill.slug as PrintName) : "blank";
  return <Print name={name} paper={categoryInfo(skill.category).paper} className={className} />;
}

/** A sheet pegged to a line. */
export function Hung({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`hung ${className}`}>
      <Peg />
      <div className="sheet">{children}</div>
    </div>
  );
}

export function Peg() {
  return (
    <svg viewBox="0 0 14 30" aria-hidden="true" className="peg">
      <path d="M1.4 1.2 6.6.6 6.4 29 2 28.4Z" fill="#e3bd86" />
      <path d="M7.4.8 12.8 1.4 12 28.6 7.6 29.2Z" fill="#c4955a" />
      <path d="M.8 11.4 13.4 10.8 13.2 14.6 1 15Z" fill="#14262b" />
    </svg>
  );
}
