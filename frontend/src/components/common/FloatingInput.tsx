import { forwardRef, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";

interface FloatingInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: ReactNode;
}

export const FloatingInput = forwardRef<
  HTMLInputElement,
  FloatingInputProps
>(
  (
    {
      label,
      error,
      icon,
      className,
      id,
      onFocus,
      onBlur,
      onChange,
      value,
      defaultValue,
      ...props
    },
    ref,
  ) => {
    const [focused, setFocused] = useState(false);
    const [internalValue, setInternalValue] = useState(
      String(value ?? defaultValue ?? ""),
    );

    const hasValue =
      value !== undefined
        ? String(value).length > 0
        : internalValue.length > 0;

    const floating = focused || hasValue;

    return (
      <div className="space-y-1">
        <div className="relative">
          {icon && (
            <div
              className={cn(
                "pointer-events-none absolute left-3 top-1/2 z-10",
                "-translate-y-1/2 transition-colors",
                floating ? "text-blue-500" : "text-slate-400",
              )}
            >
              {icon}
            </div>
          )}

          <Input
            {...props}
            ref={ref}
            id={id}
            value={value}
            defaultValue={defaultValue}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            onChange={(e) => {
              setInternalValue(e.target.value);
              onChange?.(e);
            }}
            placeholder=" "
            className={cn(
              "peer h-12 rounded-xl",
              "border border-white/60",
              "backdrop-blur-[2px]",
              "shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]",
              "text-sm text-slate-900 placeholder:text-transparent",
              "focus-visible:border-blue-400/70",
              "transition-all duration-200",
              "dark:border-white/15",
              "dark:text-white",
              icon ? "pl-10" : "px-3",
              className,
            )}
          />

          <label
            htmlFor={id}
            className={cn(
              "pointer-events-none absolute top-1/2 z-10 px-2 rounded-sm",
              "-translate-y-1/2 origin-left truncate",
              "transition-all duration-200",
              icon ? "left-10" : "left-3",
              floating
                ? "top-0 scale-85 text-blue-600 dark:text-blue-400 backdrop-blur-xl"
                : "text-slate-400",
            )}
          >
            {label}
          </label>
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
    );
  },
);

FloatingInput.displayName = "FloatingInput";