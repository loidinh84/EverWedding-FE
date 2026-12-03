import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export function ToggleSwitch({ checked, onChange, disabled = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "bg-[#3B52DE]" : "bg-stone-300"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function ToggleRow({ title, description, checked, onChange, disabled = false, badge }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold text-[#1F1A17]">{title}</p>
          {badge && (
            <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold text-[#3B52DE]">
              {badge}
            </span>
          )}
        </div>
        {description && (
          <p className="mt-0.5 text-[11px] leading-relaxed text-stone-500">
            {description}
          </p>
        )}
      </div>
      <ToggleSwitch
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        label={title}
      />
    </div>
  );
}

export function SectionCard({ title, description, action, children }) {
  return (
    <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      {(title || description || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3.5">
          <div>
            {title && (
              <h2 className="text-sm font-bold text-[#1F1A17]">{title}</h2>
            )}
            {description && (
              <p className="mt-0.5 text-xs text-stone-500">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <div>{children}</div>
    </section>
  );
}

export function AccordionSection({ title, description, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-stone-50/70 transition cursor-pointer"
      >
        <div>
          <h2 className="text-sm font-bold text-[#1F1A17]">{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-stone-500">{description}</p>
          )}
        </div>
        {open ? (
          <ChevronUp size={16} className="shrink-0 text-stone-500" />
        ) : (
          <ChevronDown size={16} className="shrink-0 text-stone-500" />
        )}
      </button>
      {open && (
        <div className="border-t border-stone-100 px-5 pb-5 pt-3">
          {children}
        </div>
      )}
    </section>
  );
}
