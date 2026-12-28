"use client";

import { useRef } from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { FIELD } from "./ui";

export type SelectOption = { value: string; label: string; hint?: string };

type Props = {
  id?: string;
  name: string;
  options: readonly SelectOption[];
  defaultValue?: string;
  required?: boolean;
  className?: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

/**
 * Desplegable del panel. Envía su valor en el FormData del formulario y emite "input" al cambiar, como un control nativo.
 * La lista se monta junto al campo y no en el body: dentro de un <dialog> modal quedaría detrás y sin interacción.
 */
export function Select({ id, name, options, defaultValue, required, className, ...aria }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="relative min-w-0">
      <SelectPrimitive.Root
        id={id}
        name={name}
        items={options}
        defaultValue={defaultValue}
        required={required}
        modal={false}
        inputRef={input}
        onValueChange={() => {
          // El valor del campo oculto se actualiza en el siguiente render.
          requestAnimationFrame(() => input.current?.dispatchEvent(new Event("input", { bubbles: true })));
        }}
      >
        <SelectPrimitive.Trigger
          {...aria}
          className={cn(
            FIELD,
            "group flex cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-default disabled:opacity-50 data-popup-open:border-brand-pink",
            className,
          )}
        >
          <SelectPrimitive.Value className="min-w-0 truncate" />
          <SelectPrimitive.Icon className="shrink-0 text-white/60 transition-transform duration-150 group-data-popup-open:rotate-180 motion-reduce:transition-none">
            <ChevronDown aria-hidden="true" className="size-4" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal container={container}>
          <SelectPrimitive.Positioner
            positionMethod="fixed"
            alignItemWithTrigger={false}
            sideOffset={6}
            collisionPadding={12}
            className="z-50 outline-none"
          >
            <SelectPrimitive.Popup className="max-h-[min(18rem,var(--available-height))] w-(--anchor-width) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded border border-white/15 bg-(--hp-raised) p-1 text-white shadow-xl shadow-black/40 outline-none transition-[opacity,transform] duration-150 data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0 motion-reduce:transition-none">
              <SelectPrimitive.List>
                {options.map((option) => (
                  <SelectPrimitive.Item
                    key={option.value}
                    value={option.value}
                    className="group/item flex min-h-10 cursor-pointer select-none items-center gap-3 rounded-[3px] px-2.5 py-2 text-sm text-white/80 outline-none data-highlighted:bg-white/10 data-highlighted:text-white data-selected:font-semibold data-selected:text-white"
                  >
                    <span className="min-w-0 flex-1">
                      <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                      {option.hint && <span className="block text-xs font-normal leading-5 text-white/60">{option.hint}</span>}
                    </span>
                    <SelectPrimitive.ItemIndicator className="shrink-0 text-brand-pink-3">
                      <Check aria-hidden="true" className="size-4" />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.List>
            </SelectPrimitive.Popup>
          </SelectPrimitive.Positioner>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      <div ref={container} />
    </div>
  );
}
