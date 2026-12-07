"use client";

import * as React from "react";

import { cn } from "@/shared/lib/utils";
import { useTableScrollEdges } from "./use-table-scroll-edges";

/**
 * Pinned columns — the row's identity on the left, its actions on the right,
 * kept on screen while the middle scrolls sideways (at every width):
 *
 *   <TableHead sticky="left">Tracking ID</TableHead>   <TableCell sticky="left">…</TableCell>
 *   <TableHead sticky="right">Action</TableHead>       <TableCell sticky="right">…</TableCell>
 *
 * - The divider beside a pinned column only appears while columns are
 *   actually scrolled under it, so a table that fits looks exactly as before.
 * - Pinned cells are opaque: the header on `bg-card`, body cells on `bg-card`
 *   with the row's hover colour made solid. A row with its own background
 *   passes the matching opaque colour on the cell.
 * - Two pinned columns on one side (a toggle, then the identity): give the
 *   first a fixed width and offset the second, e.g. `w-10` then `left-10`.
 */
const STICKY_SIDE = {
  left: "sticky left-0 z-10 border-r border-r-transparent group-data-[scroll-start=true]/table:border-r-border/70",
  right: "sticky right-0 z-10 border-l border-l-transparent group-data-[scroll-end=true]/table:border-l-border/70",
} as const;

const STICKY_BG = {
  head: "bg-card",
  // TableRow hovers to bg-secondary/60 (see-through); a pinned cell needs the
  // same colour made opaque or the scrolled columns show through it.
  cell: "bg-card group-hover/row:bg-[color-mix(in_srgb,var(--secondary)_60%,var(--card))]",
} as const;

export type StickySide = keyof typeof STICKY_SIDE;

/** Classes for a pinned raw <th>/<td> — TableHead/TableCell take `sticky` instead. */
export function stickyCellClass(side: StickySide | undefined, part: "head" | "cell"): string {
  return side ? `${STICKY_SIDE[side]} ${STICKY_BG[part]}` : "";
}

/**
 * The scroll container is part of the primitive, not the caller's job.
 *
 * The protected shell gives `<main>`'s inner column `min-w-0` so a wide child
 * scrolls inside the column instead of stretching the whole page. That only
 * works if the child actually owns an `overflow-x-auto` box — so every table
 * gets one here, and no page can forget it.
 */
function Table({ className, ...props }: React.ComponentProps<"table">) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  useTableScrollEdges(containerRef);

  return (
    <div
      ref={containerRef}
      data-slot="table-container"
      // `isolate` keeps pinned cells' z-index inside the table, so they never
      // paint over menus, overlays or the app header.
      className="group/table isolate w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b [&_tr]:border-border/70", className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "group/row border-b border-border/70 transition-colors hover:bg-secondary/60",
        className,
      )}
      {...props}
    />
  );
}

function TableHead({
  className,
  sticky,
  ...props
}: React.ComponentProps<"th"> & { sticky?: StickySide }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-11 whitespace-nowrap px-4 text-left align-middle text-xs font-semibold uppercase tracking-wide text-muted-foreground",
        stickyCellClass(sticky, "head"),
        className,
      )}
      {...props}
    />
  );
}

function TableCell({
  className,
  sticky,
  ...props
}: React.ComponentProps<"td"> & { sticky?: StickySide }) {
  return (
    <td
      data-slot="table-cell"
      className={cn("px-4 py-3 align-middle", stickyCellClass(sticky, "cell"), className)}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

/**
 * A centred message spanning the whole table — "no results", "failed to load".
 *
 * Lives here rather than in each feature so the `colSpan` and the row height
 * stay consistent: an empty state that is shorter than a populated row makes
 * the card jump as a filter narrows the list to nothing.
 */
function TableEmpty({
  colSpan,
  children,
}: {
  colSpan: number;
  children: React.ReactNode;
}) {
  return (
    <TableRow data-slot="table-empty" className="hover:bg-transparent">
      <TableCell
        colSpan={colSpan}
        className="h-32 text-center text-muted-foreground"
      >
        {children}
      </TableCell>
    </TableRow>
  );
}


/**
 * The content of a full-width row inside a table that scrolls sideways — e.g.
 * a box's items table in its expanded row. It stays pinned to the visible
 * area while the outer table scrolls underneath, so a nested table scrolls on
 * its own (with its own pinned columns) instead of sliding with the outer one.
 *
 *   <TableCell colSpan={COLUMNS} className="p-0">
 *     <TableNestedContent className="p-4">…</TableNestedContent>
 *   </TableCell>
 */
function TableNestedContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="table-nested-content"
      className={cn("sticky left-0 w-[var(--table-visible-width,100%)]", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
  TableNestedContent,
  TableEmpty,
};
