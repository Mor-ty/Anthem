"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Simple chip-list input for equipment lists. Values are free-text tags.
 */
export function ChipInput({
  id,
  values,
  onChange,
  placeholder,
  suggestions,
}: {
  id: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  suggestions?: string[];
}) {
  const [draft, setDraft] = useState("");

  function add(value: string) {
    const trimmed = value.trim();
    if (trimmed && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
    }
    setDraft("");
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Add item"
          onClick={() => add(draft)}
        >
          <Plus className="size-4" />
        </Button>
      </div>

      {values.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <li
              key={value}
              className={cn(
                "inline-flex items-center gap-1 rounded-full bg-ink-100 px-2.5 py-1",
                "text-xs font-medium text-ink-700"
              )}
            >
              {value}
              <button
                type="button"
                aria-label={`Remove ${value}`}
                className="text-ink-400 hover:text-ink-800"
                onClick={() => onChange(values.filter((v) => v !== value))}
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {suggestions && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions
            .filter((s) => !values.includes(s))
            .slice(0, 8)
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => add(s)}
                className="rounded-full border border-ink-200 px-2.5 py-1 text-xs text-ink-500 transition-colors hover:border-violet-400 hover:text-violet-700"
              >
                + {s}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
