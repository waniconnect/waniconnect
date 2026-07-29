"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon } from "lucide-react";

import { cn } from "./utils";

function Select({
  ...props
}) {
  return <SelectPrimitive.Root data-slot="select" {...props} />;
}

function SelectGroup({
  ...props
}) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function SelectValue({
  className,
  ...props
}) {
  return <SelectPrimitive.Value data-slot="select-value" className={cn("truncate block", className)} {...props} />;
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-4 py-3 text-sm text-[#1A1A1A] min-w-0 whitespace-nowrap transition-all outline-none cursor-pointer",
        "data-[placeholder]:text-[#9CA3AF]",
        "hover:border-[#6C5CE7] focus-visible:border-[#6C5CE7] focus-visible:ring-2 focus-visible:ring-[#6C5CE7]/10",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <span className="flex-1 min-w-0 overflow-hidden block text-left">
        {children}
      </span>
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-4 text-[#9CA3AF] flex-shrink-0" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  ...props
}) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          // Above fixed signup FlowScreen (z-55) and other mobile overlays — portal must sit on top.
          "z-[200] max-h-[min(360px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_8px_32px_rgba(0,0,0,0.12)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className,
        )}
        position={position}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1.5",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1",
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-[#9CA3AF]", className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ...props
}) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-xl py-2.5 pr-9 pl-3 text-sm font-medium text-[#1A1A1A] outline-none transition-colors",
        "hover:bg-[#F5F3FF] hover:text-[#6C5CE7]",
        "focus:bg-[#F5F3FF] focus:text-[#6C5CE7]",
        "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    >
      <span className="absolute right-2.5 flex size-5 items-center justify-center rounded-md">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-3.5 text-[#6C5CE7]" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1.5 my-1.5 h-px bg-[#F3F4F6]", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className,
      )}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn(
        "flex cursor-default items-center justify-center py-1",
        className,
      )}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  );
}

function SelectWithOtherInput({
  value,
  onValueChange,
  options = [],
  selectPlaceholder = "Select option",
  otherValue = "Other",
  otherInputValue,
  onOtherInputChange,
  otherInputPlaceholder = "Please specify",
  clearOtherOnChange = false,
  className,
  selectClassName,
  inputClassName,
  disabled,
}) {
  const isOtherSelected = value === otherValue;

  const handleValueChange = (nextValue) => {
    onValueChange?.(nextValue);
    if (clearOtherOnChange && nextValue !== otherValue) {
      onOtherInputChange?.("");
    }
  };

  return (
    <div className={cn("flex w-full items-stretch gap-2", className)}>
      <div
        className={cn(
          "min-w-0 transition-[flex-basis] duration-150",
          isOtherSelected ? "sm:min-w-[160px] sm:flex-[0_0_45%]" : "flex-1",
          selectClassName,
        )}
      >
        <Select value={value} onValueChange={handleValueChange} disabled={disabled}>
          <SelectTrigger>
            <SelectValue placeholder={selectPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => {
              const parsedOption = typeof option === "string"
                ? { value: option, label: option }
                : option;

              return (
                <SelectItem key={parsedOption.value} value={parsedOption.value}>
                  {parsedOption.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {isOtherSelected && (
        <input
          type="text"
          value={otherInputValue ?? ""}
          onChange={(event) => onOtherInputChange?.(event.target.value)}
          placeholder={otherInputPlaceholder}
          disabled={disabled}
          className={cn(
            "flex-1 min-w-0 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-4 py-3 text-sm text-[#1A1A1A] transition-all outline-none",
            "placeholder:text-[#9CA3AF]",
            "hover:border-[#6C5CE7] focus-visible:border-[#6C5CE7] focus-visible:ring-2 focus-visible:ring-[#6C5CE7]/10",
            "disabled:cursor-not-allowed disabled:opacity-50",
            inputClassName,
          )}
        />
      )}
    </div>
  );
}

function MultiSelectWithOtherInput({
  values = [],
  onValuesChange,
  options = [],
  placeholder = "Select options",
  otherValue = "Other",
  otherInputValue,
  onOtherInputChange,
  otherInputPlaceholder = "Please specify",
  className,
}) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  const triggerRef = React.useRef(null);
  const [menuStyle, setMenuStyle] = React.useState(null);

  React.useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  React.useEffect(() => {
    if (!open || !triggerRef.current) return;

    const updatePosition = () => {
      const rect = triggerRef.current.getBoundingClientRect();
      const viewportPadding = 12;
      const width = Math.min(Math.max(rect.width, 240), window.innerWidth - viewportPadding * 2);
      setMenuStyle({
        position: "fixed",
        top: Math.min(rect.bottom + 8, window.innerHeight - 320),
        left: Math.min(rect.left, window.innerWidth - width - viewportPadding),
        width,
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  const toggle = (opt) => {
    if (values.includes(opt)) {
      onValuesChange?.(values.filter((v) => v !== opt));
      if (opt === otherValue) onOtherInputChange?.("");
    } else {
      onValuesChange?.([...values, opt]);
    }
  };

  const isOtherSelected = values.includes(otherValue);
  const displayValues = values.filter((v) => v !== otherValue);
  if (isOtherSelected) displayValues.push(otherInputValue ? otherInputValue : "Other");
  const displayText = displayValues.length <= 3
    ? displayValues.join(", ")
    : `${displayValues.length} selected`;

  return (
    <div className={cn("flex w-full items-stretch gap-2", className)} ref={ref}>
      <div className={cn("min-w-0 relative", isOtherSelected ? "sm:min-w-[160px] sm:flex-[0_0_45%]" : "flex-1")}>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#11131f] px-4 py-3 text-sm text-left text-[#1A1A1A] dark:text-[#e8e9f3] transition-all outline-none cursor-pointer hover:border-[#6B1428] focus-visible:border-[#6B1428] focus-visible:ring-2 focus-visible:ring-[#6B1428]/10"
        >
          <span className={cn("flex-1 min-w-0 truncate", values.length === 0 && "text-[#9CA3AF] dark:text-[#8b8fa8]")}>
            {values.length === 0 ? placeholder : displayText}
          </span>
          <ChevronDownIcon className={cn("size-4 text-[#9CA3AF] dark:text-[#8b8fa8] flex-shrink-0 transition-transform duration-150", open && "rotate-180")} />
        </button>
        {open && (
          <div
            style={menuStyle || undefined}
            className="z-[260] overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#1b1e2d] shadow-[0_14px_40px_rgba(0,0,0,0.28)]"
          >
            <div className="p-1.5 max-h-[260px] overflow-y-auto">
              {options.map((opt) => {
                const checked = values.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggle(opt)}
                    className="flex w-full items-center gap-3 rounded-xl py-2.5 px-3 text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] transition-colors hover:bg-[#FDF1E8] dark:hover:bg-[#252840] hover:text-[#6B1428] dark:hover:text-[#E8D5A3] cursor-pointer text-left"
                  >
                    <span
                      className={cn(
                        "flex size-4 flex-shrink-0 items-center justify-center rounded border transition-colors",
                        checked ? "bg-[#6B1428] border-[#6B1428]" : "border-[#D1D5DB] dark:border-[#4b516c] bg-white dark:bg-[#11131f]",
                      )}
                    >
                      {checked && <CheckIcon className="size-3 text-white" />}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      {isOtherSelected && (
        <input
          type="text"
          value={otherInputValue ?? ""}
          onChange={(e) => onOtherInputChange?.(e.target.value)}
          placeholder={otherInputPlaceholder}
          className="flex-1 min-w-0 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#11131f] px-4 py-3 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] transition-all outline-none placeholder:text-[#9CA3AF] dark:placeholder:text-[#8b8fa8] hover:border-[#6B1428] focus-visible:border-[#6B1428] focus-visible:ring-2 focus-visible:ring-[#6B1428]/10"
        />
      )}
    </div>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  SelectWithOtherInput,
  MultiSelectWithOtherInput };
