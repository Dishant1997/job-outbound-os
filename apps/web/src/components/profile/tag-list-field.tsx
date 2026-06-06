"use client";

import { useCallback, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const inputClass =
  "min-w-[120px] flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground";

type TagListFieldProps = {
  id?: string;
  label: string;
  description?: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  maxItems?: number;
  disabled?: boolean;
};

export function TagListField({
  id,
  label,
  description,
  value,
  onChange,
  placeholder = "Type and press Enter",
  maxItems = 50,
  disabled,
}: TagListFieldProps) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const commitDraft = useCallback(() => {
    const t = draft.trim();
    if (!t) return;
    if (value.length >= maxItems) {
      setDraft("");
      return;
    }
    const exists = value.some((x) => x.toLowerCase() === t.toLowerCase());
    if (!exists) {
      onChange([...value, t]);
    }
    setDraft("");
  }, [draft, value, onChange, maxItems]);

  function removeAt(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitDraft();
      return;
    }
    if (e.key === "Backspace" && draft === "" && value.length > 0) {
      e.preventDefault();
      removeAt(value.length - 1);
    }
  }

  return (
    <div className="space-y-2">
      <div>
        <label
          htmlFor={id}
          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
        >
          {label}
        </label>
        {description ? (
          <p id={id ? `${id}-hint` : undefined} className="mt-1 text-xs text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div
        className={cn(
          "flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-background px-2 py-1.5 shadow-sm ring-offset-background transition-colors",
          "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
          disabled && "pointer-events-none opacity-50",
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag, i) => (
          <span
            key={`${tag}-${i}`}
            className="inline-flex max-w-full items-center gap-0.5 rounded-md border border-border bg-muted/60 px-2 py-0.5 text-xs font-medium text-foreground"
          >
            <span className="truncate">{tag}</span>
            <button
              type="button"
              className="ml-0.5 shrink-0 rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
              onClick={(ev) => {
                ev.stopPropagation();
                removeAt(i);
              }}
              aria-label={`Remove ${tag}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          type="text"
          className={inputClass}
          value={draft}
          disabled={disabled}
          placeholder={value.length === 0 ? placeholder : undefined}
          aria-describedby={description && id ? `${id}-hint` : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (draft.trim()) commitDraft();
          }}
        />
      </div>
    </div>
  );
}
