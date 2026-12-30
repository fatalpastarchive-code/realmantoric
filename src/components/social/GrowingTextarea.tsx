"use client";

import { cn } from "@/lib/utils";

type Props = {
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  className?: string;
};

/** Grows with the text, so long posts are written in full view. Ctrl or Cmd + Enter sends. */
export function GrowingTextarea({ name, value, onChange, placeholder, label, className }: Props) {
  return (
    <textarea
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
      }}
      placeholder={placeholder}
      aria-label={label}
      className={cn(
        "field-sizing-content block max-h-[60vh] w-full resize-none bg-transparent text-base leading-relaxed text-foreground outline-none placeholder:text-foreground/50",
        className,
      )}
    />
  );
}
