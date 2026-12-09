"use client";

import { useId, useRef, useState } from "react";

const MAX_SUGGESTIONS = 8;

/**
 * Free-text ingredient name input with suggestions drawn from ingredients
 * already used elsewhere (pantry items + recipes). Typing something not in
 * `options` is always allowed — this never blocks on an unmatched name, it
 * just helps you reuse the exact spelling you've already used so matching
 * (see lib/ingredient-name.ts) lines items up more often.
 */
export function IngredientAutocomplete({
  name,
  value,
  onChange,
  options,
  placeholder,
  required,
  className,
  wrapperClassName = "",
}: {
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
  className?: string;
  wrapperClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const blurTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const q = value.trim().toLowerCase();
  const suggestions = q
    ? options.filter((o) => o.toLowerCase().includes(q) && o.toLowerCase() !== q).slice(0, MAX_SUGGESTIONS)
    : [];

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        name={name}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          blurTimeout.current = setTimeout(() => setOpen(false), 100);
        }}
        placeholder={placeholder}
        required={required}
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        className={className}
      />
      {open && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-border bg-surface py-1 text-sm shadow-md"
        >
          {suggestions.map((s) => (
            <li key={s}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(e) => {
                  e.preventDefault();
                  if (blurTimeout.current) clearTimeout(blurTimeout.current);
                  onChange(s);
                  setOpen(false);
                }}
                className="block w-full px-3 py-1.5 text-left hover:bg-background"
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
