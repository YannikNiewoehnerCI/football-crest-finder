"use client";

import type { ComponentProps } from "@/lib/component-registry";
import type { DynamicString } from "@/lib/a2ui-types";

interface TableColumn {
  header?: DynamicString;
  path?: string;
}

/** Resolves a slash-separated pointer (e.g. "venue/name") within a row object. */
function cellValue(row: unknown, path: string | undefined): string {
  if (!path || row == null || typeof row !== "object") return "";
  let current: unknown = row;
  for (const segment of path.replace(/^\//, "").split("/")) {
    if (current == null || typeof current !== "object") return "";
    current = (current as Record<string, unknown>)[segment];
  }
  return current == null || typeof current === "object" ? "" : String(current);
}

/**
 * Custom A2UI Table component — a compact data table as an alternative to
 * card lists. `rows` binds to an array in the data model; column paths are
 * relative to each row item.
 */
export function A2UITable({ component, resolvers }: ComponentProps) {
  const columns: TableColumn[] = Array.isArray(component.columns)
    ? (component.columns as TableColumn[])
    : [];
  const rowsRaw = resolvers.resolveRaw(component.rows);
  const rows = Array.isArray(rowsRaw) ? rowsRaw : [];

  if (columns.length === 0 || rows.length === 0) {
    return <div className="text-sm text-text-muted">No table data</div>;
  }

  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-overlay/50">
            {columns.map((col, i) => (
              <th
                key={i}
                className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-text-muted"
              >
                {resolvers.resolveString(col.header)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} className="border-b border-border/50 last:border-b-0">
              {columns.map((col, ci) => (
                <td key={ci} className="px-3 py-2 text-text-primary">
                  {cellValue(row, col.path)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
