/** Two quick strokes of a red grease pencil. */
export function Scribble() {
  return (
    <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true" className="scribble">
      <path pathLength="1" d="M5 9C24 19 38 26 52 33S82 49 95 53" />
      <path pathLength="1" d="M94 7C78 17 62 24 47 33S18 49 6 55" />
    </svg>
  );
}
