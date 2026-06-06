"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import {
  INDUSTRY_PRESETS,
  mergeIndustries,
  partitionIndustries,
} from "@/lib/industry-presets";

import { TagListField } from "./tag-list-field";

type IndustryFieldProps = {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
};

export function IndustryField({
  value,
  onChange,
  disabled,
}: IndustryFieldProps) {
  const [query, setQuery] = useState("");
  const { preset, custom } = useMemo(
    () => partitionIndustries(value),
    [value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...INDUSTRY_PRESETS];
    return INDUSTRY_PRESETS.filter((p) => p.toLowerCase().includes(q));
  }, [query]);

  function togglePreset(label: string) {
    const { preset: p, custom: c } = partitionIndustries(value);
    let nextPreset: string[];
    if (p.includes(label)) {
      nextPreset = p.filter((x) => x !== label);
    } else {
      if (value.length >= 50) return;
      nextPreset = [...p, label];
    }
    onChange(mergeIndustries(nextPreset, c));
  }

  function onCustomChange(nextCustom: string[]) {
    const { preset: p } = partitionIndustries(value);
    onChange(mergeIndustries(p, nextCustom));
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label
          htmlFor="industry-search"
          className="text-sm font-medium leading-none"
        >
          Industries (browse list)
        </label>
        <p className="text-xs text-muted-foreground">
          Search and select any that apply. Your selections appear with custom
          industries below when you save.
        </p>
        <input
          id="industry-search"
          type="search"
          autoComplete="off"
          disabled={disabled}
          placeholder="Search industries…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={cn(
            "flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm ring-offset-background",
            "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            disabled && "opacity-50",
          )}
        />
        <div
          className="max-h-56 overflow-y-auto rounded-lg border border-border bg-muted/20 p-2"
          role="group"
          aria-label="Industry list"
        >
          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-center text-xs text-muted-foreground">
              No matches. Try another search or add under &quot;Other
              industries&quot;.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {filtered.map((label) => {
                const checked = preset.includes(label);
                return (
                  <li key={label}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-background",
                        disabled && "pointer-events-none opacity-50",
                      )}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 shrink-0 rounded border-input"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => togglePreset(label)}
                      />
                      <span className="leading-snug">{label}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {preset.length} from list
          {custom.length > 0 ? ` · ${custom.length} other` : ""}
          {value.length > 0 ? ` · ${value.length} / 50 total` : ""}
        </p>
      </div>

      <TagListField
        id="industries-custom"
        label="Other industries"
        description="Anything not in the list above—niche sectors, sub-industries, or your own wording."
        placeholder="e.g. Climate fintech — press Enter"
        value={custom}
        onChange={onCustomChange}
        disabled={disabled}
        maxItems={Math.max(0, 50 - preset.length)}
      />
    </div>
  );
}
