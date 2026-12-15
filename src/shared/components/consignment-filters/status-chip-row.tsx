"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { cn } from "@/shared/lib/utils";

/**
 * Status chips in one row (QA FE-127).
 *
 * As many chips as fit the width are shown, one click each. The rest wait in
 * a "More" popup where each click selects or unselects at once (no Apply). A
 * chosen status then shows in the row, so it can be removed with one click;
 * unchosen chips make room for it from the right. On a wide screen where
 * everything fits, there is no More button at all.
 *
 * Widths are measured from a hidden copy of the row, so the split follows the
 * real labels and font, and is recomputed whenever the row is resized.
 */

const GAP = 6; // `gap-1.5`
const CHIP =
  "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs transition-colors";

export interface StatusOption {
  key: string;
  label: string;
}

export function StatusChipRow({
  value,
  options,
  onChange,
  label = "statuses",
}: {
  value: string[];
  options: StatusOption[];
  onChange: (next: string[]) => void;
  /** Used in the More button's accessible name, e.g. "More statuses". */
  label?: string;
}) {
  const rowRef = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const [layout, setLayout] = React.useState<{ width: number; chips: number[]; more: number } | null>(null);

  // Measure inside the observer's callback (it also fires once on observe),
  // never synchronously in the effect body.
  React.useEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return;

    const observer = new ResizeObserver(() => {
      const children = Array.from(measure.children) as HTMLElement[];
      const moreEl = children[children.length - 1];
      setLayout({
        width: row.clientWidth,
        chips: children.slice(0, -1).map((child) => child.offsetWidth),
        more: moreEl?.offsetWidth ?? 96,
      });
    });
    observer.observe(row);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [options]);

  const shown = React.useMemo(() => {
    if (!layout || layout.chips.length !== options.length) return null;
    const total = layout.chips.reduce((sum, w) => sum + w + GAP, 0) - GAP;
    if (total <= layout.width) return new Set(options.map((o) => o.key));

    const room = layout.width - layout.more - GAP;
    const keep = new Set<string>();
    let used = 0;
    const take = (index: number) => {
      keep.add(options[index]!.key);
      used += layout.chips[index]! + GAP;
    };
    // Chosen statuses first, so they are always visible…
    options.forEach((o, i) => {
      if (value.includes(o.key)) take(i);
    });
    // …then the rest in the API's order while they fit.
    options.forEach((o, i) => {
      if (!keep.has(o.key) && used + layout.chips[i]! <= room) take(i);
    });
    return keep;
  }, [layout, options, value]);

  const hidden = shown ? options.filter((o) => !shown.has(o.key)) : [];
  const toggle = (key: string) =>
    onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);

  if (options.length === 0) return null;

  return (
    <div className="relative min-w-0">
      {/* Hidden copy used only for measuring: every chip, then the More button. */}
      <div
        ref={measureRef}
        aria-hidden
        className="pointer-events-none invisible absolute left-0 top-0 flex gap-1.5"
      >
        {options.map((o) => (
          <span key={o.key} className={cn(CHIP, "border-border")}>
            {o.label}
          </span>
        ))}
        <span className="inline-flex h-7 shrink-0 items-center gap-1 px-2.5 text-xs">
          More (99) <ChevronDown className="size-3.5" />
        </span>
      </div>

      <div ref={rowRef} className="flex min-w-0 flex-nowrap items-center gap-1.5 overflow-hidden">
        {options
          .filter((o) => !shown || shown.has(o.key))
          .map((o) => {
            const selected = value.includes(o.key);
            return (
              <button
                key={o.key}
                type="button"
                aria-pressed={selected}
                onClick={() => toggle(o.key)}
                className={cn(
                  CHIP,
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-accent",
                )}
              >
                {o.label}
              </button>
            );
          })}

        {hidden.length > 0 ? (
          <MorePopup options={hidden} value={value} label={label} onToggle={toggle} />
        ) : null}
      </div>
    </div>
  );
}

function MorePopup({
  options,
  value,
  label,
  onToggle,
}: {
  options: StatusOption[];
  value: string[];
  label: string;
  onToggle: (key: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  // The list is frozen while the popup is open: a status picked here moves
  // into the row, and without the snapshot it would vanish from under the
  // pointer. Reopening shows the current overflow.
  const [snapshot, setSnapshot] = React.useState<StatusOption[]>([]);

  const openChange = (next: boolean) => {
    if (next) setSnapshot(options);
    setOpen(next);
  };

  const list = open ? snapshot : options;

  return (
    <Popover open={open} onOpenChange={openChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 shrink-0 gap-1 rounded-full px-2.5 text-xs"
          aria-label={`More ${label} (${options.length})`}
        >
          More ({options.length})
          <ChevronDown className="size-3.5" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2">
        <div className="max-h-72 space-y-0.5 overflow-y-auto">
          {list.map((o) => {
            const id = `more-status-${o.key}`;
            return (
              <label
                key={o.key}
                htmlFor={id}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
              >
                <Checkbox
                  id={id}
                  checked={value.includes(o.key)}
                  onCheckedChange={() => onToggle(o.key)}
                />
                {o.label}
              </label>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
