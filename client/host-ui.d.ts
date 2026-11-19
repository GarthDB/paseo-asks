import type { ReactElement } from "react";

// COMPAT(workspaceRowBadge): Paseo 0.16 supplies WorkspaceRowBadge; the pinned SDK types (0.15.3) predate it.
declare module "@getpaseo/plugin/client/ui" {
  export function WorkspaceRowBadge(props: {
    icon?: string;
    label?: string;
    tone?: "muted" | "success" | "warning" | "danger" | "info";
    accessibilityLabel?: string;
  }): ReactElement | null;
}
