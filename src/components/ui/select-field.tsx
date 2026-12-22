"use client"

import { cn } from "cn"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export type SelectOption = { value: string | number; label: string }

// Radix does not allow an empty item value, so "" (for example "All teams") travels as this key.
const EMPTY = "__empty__"

const LOOK = {
  // A form field that fills its row.
  field: "h-10 w-full rounded-lg border-border bg-background px-3.5 text-[13px] text-foreground",
  // A bare value inside a label, for filter pills.
  inline: "h-auto gap-1.5 border-0 bg-transparent p-0 text-[13px] font-medium text-foreground shadow-none focus-visible:ring-0 dark:bg-transparent dark:hover:bg-transparent",
} as const

// The one dropdown for the app: shadcn Select over a plain options list. It reports the value as a string.
export function SelectField({
  value,
  onChange,
  options,
  look = "field",
  className,
  disabled,
  placeholder,
  "aria-label": ariaLabel,
}: {
  value: string | number
  onChange: (value: string) => void
  options: readonly SelectOption[]
  look?: keyof typeof LOOK
  className?: string
  disabled?: boolean
  placeholder?: string
  "aria-label"?: string
}) {
  const key = (v: string | number) => (String(v) === "" ? EMPTY : String(v))
  return (
    <Select value={key(value)} onValueChange={(v) => onChange(v === EMPTY ? "" : v)} disabled={disabled}>
      <SelectTrigger aria-label={ariaLabel} className={cn(LOOK[look], className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={key(o.value)} value={key(o.value)}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
