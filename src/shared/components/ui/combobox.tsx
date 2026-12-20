"use client";

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/ui/popover";
import { openOnKeyDown } from "./combobox-keys";
import { cn } from "@/shared/lib/utils";

/**
 * Searchable select over a list already in memory — countries, states, cities,
 * and the enum lists that arrive with `/meta`.
 *
 * For anything paginated behind an endpoint, use `AsyncCombobox` instead.
 */

export interface ComboboxOption {
  value: string;
  label: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  /**
   * Lets the user keep text that matches no option. On for the lists the API
   * accepts free values for (quantity codes); off for country, where a typo
   * would be sent as an ISO code and rejected.
   */
  allowCustomValue?: boolean;
  "aria-invalid"?: boolean;
  /** Ties the trigger to a field label (`<label htmlFor={id}>`) and lets focus-first-error reach it. */
  id?: string;
  /** Accessible name when there is no visible label; defaults to the placeholder (QA FE-132). */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

export function Combobox({
  options,
  value,
  onChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyText = "No results found.",
  disabled,
  className,
  allowCustomValue = true,
  "aria-invalid": ariaInvalid,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  // A value with no matching option is either a free-typed entry or a code
  // whose list has not loaded — either way, showing it beats showing nothing.
  const selected = options.find((option) => option.value === value);
  const displayLabel = selected?.label ?? value;

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return options;

    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) ||
        option.value.toLowerCase().includes(query),
    );
  }, [options, search]);

  const commitCustomValue = () => {
    const custom = search.trim();
    if (!custom) return;
    onChange(custom);
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // Reset on open, not on close — clearing while the panel animates out
        // makes the list visibly re-render as it disappears.
        if (next) setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          onKeyDown={(event) =>
            openOnKeyDown(event, (typed) => {
              setOpen(true);
              // Keys typed before the search box has focus add up.
              if (typed) setSearch((current) => (open ? current + typed : typed));
            })
          }
          id={id}
          aria-label={
            ariaLabelledBy
              ? undefined
              : [ariaLabel ?? placeholder, displayLabel].filter(Boolean).join(": ")
          }
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-expanded={open}
          aria-invalid={ariaInvalid}
          disabled={disabled}
          className={cn(
            "h-11 w-full justify-between bg-secondary px-3.5 font-normal",
            "border-transparent hover:bg-secondary/80",
            "aria-invalid:border-destructive/50 aria-invalid:ring-2 aria-invalid:ring-destructive/20",
            !value && "text-muted-foreground",
            className,
          )}
        >
          <span className="truncate">{displayLabel || placeholder}</span>
          <ChevronsUpDown aria-hidden className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] p-0">
        {/* Filtering happens above, so cmdk's own matcher is turned off —
            leaving both on would score the list twice with different rules. */}
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {filtered.length === 0 && !(allowCustomValue && search.trim()) ? (
              <CommandEmpty>{emptyText}</CommandEmpty>
            ) : null}

            <CommandGroup>
              {/* "Use …" sits at the top, as a real row, so the user never has
                  to scroll past the whole list to reach it and the arrow keys
                  and Enter reach it like any option. */}
              {allowCustomValue && search.trim() ? (
                <CommandItem
                  key="__use__"
                  value={`__use__${search.trim()}`}
                  onSelect={commitCustomValue}
                  className="text-muted-foreground"
                >
                  Use &ldquo;{search.trim()}&rdquo;
                </CommandItem>
              ) : null}
              {filtered.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.value}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  <Check
                    aria-hidden
                    className={cn(
                      "mr-2 size-4",
                      value === option.value ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="truncate">{option.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
