import { FilePen, FileText, Globe, KeyRound, MousePointerClick, SquareTerminal } from "lucide-react";
import type { PermissionId } from "@/lib/types";

const icons = {
  read: FileText,
  write: FilePen,
  network: Globe,
  shell: SquareTerminal,
  secrets: KeyRound,
  browser: MousePointerClick,
} satisfies Record<PermissionId, unknown>;

export function PermissionIcon({ id, size = 18 }: { id: PermissionId; size?: number }) {
  const Icon = icons[id];
  return <Icon size={size} strokeWidth={2} aria-hidden="true" />;
}
