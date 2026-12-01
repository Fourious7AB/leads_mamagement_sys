import React, { useId } from "react";
import { Info } from "lucide-react";
import {
  POSITIVE_QUESTIONS,
  PURCHASE_TIMELINE_OPTIONS,
  CLIENT_MOOD_OPTIONS,
  NEGATIVE_QUESTIONS,
  normalizeLeadScoring,
} from "@/lib/leadScoring";

export default function LeadScoringQuestionnaire({
  value,
  onChange,
  disabled = false,
  inactivityPenalty = 0,
  daysSinceResponse = 0,
  isFrozen = false,
  showAutoNote = true,
  compact = false,
}) {
  const uid = useId();
  const scoring = normalizeLeadScoring(value);

  const update = (field, nextVal) => {
    if (disabled) return;
    onChange?.({ ...scoring, [field]: nextVal });
  };

  return (
    <div className={compact ? "space-y-4" : "space-y-5"}>
      {/* 1. Positive Yes / No Qualification Questions */}
      <fieldset className="space-y-2 border-0 p-0 m-0" disabled={disabled}>
        <legend className="text-xs font-medium text-[#171717] mb-2 block">
          Qualification questions
        </legend>
        <div className="space-y-2">
          {POSITIVE_QUESTIONS.map((q) => {
            const isYes = Boolean(scoring[q.key]);
            const name = `${uid}-${q.key}`;
            return (
              <div
                key={q.key}
                className={`rounded-xl border px-3 py-2.5 bg-white transition-colors duration-150 ease-unslop ${
                  isYes ? "border-primary/35 bg-primary/[0.02]" : "border-black/[0.08]"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-medium text-[#171717] leading-snug">
                        {q.label}
                      </span>
                      {q.isDefault && (
                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-[#F4F4F5] text-[#525252]">
                          Default
                        </span>
                      )}
                    </div>
                    {!compact && q.hint && (
                      <p className="text-xs text-[#737373] mt-0.5 leading-snug">{q.hint}</p>
                    )}
                  </div>

                  {/* Explicit Yes (+pts) / No (0) segmented radio control */}
                  <div
                    role="radiogroup"
                    aria-label={q.label}
                    className="inline-flex items-center rounded-lg border border-black/[0.08] bg-[#F4F4F5] p-0.5 shrink-0"
                  >
                    <label
                      className={`relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30 ${
                        isYes
                          ? "bg-primary text-white shadow-sm"
                          : "text-[#525252] hover:text-[#171717]"
                      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                    >
                      <input
                        type="radio"
                        name={name}
                        value="yes"
                        checked={isYes}
                        onChange={() => update(q.key, true)}
                        className="sr-only"
                      />
                      <span>Yes</span>
                      <span className="font-mono tabular-nums text-[11px] opacity-90">
                        +{q.points}
                      </span>
                    </label>
                    <label
                      className={`relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30 ${
                        !isYes
                          ? "bg-white text-[#171717] shadow-sm"
                          : "text-[#525252] hover:text-[#171717]"
                      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                    >
                      <input
                        type="radio"
                        name={name}
                        value="no"
                        checked={!isYes}
                        onChange={() => update(q.key, false)}
                        className="sr-only"
                      />
                      <span>No</span>
                      <span className="font-mono tabular-nums text-[11px] text-[#737373]">0</span>
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </fieldset>

      {/* 2. Purchase Timeline (Mutually Exclusive) */}
      <fieldset className="space-y-2 border-0 p-0 m-0" disabled={disabled}>
        <legend className="text-xs font-medium text-[#171717] mb-2 block">
          Purchase timeline
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {PURCHASE_TIMELINE_OPTIONS.map((opt) => {
            const active = scoring.purchase_timeline === opt.key;
            const hasPts = opt.points > 0;
            return (
              <label
                key={opt.key}
                className={`relative flex flex-col justify-between gap-1 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30 ${
                  active
                    ? hasPts
                      ? "border-primary bg-primary/[0.06] text-[#171717]"
                      : "border-[#171717]/40 bg-white text-[#171717]"
                    : "border-black/[0.08] bg-white text-[#525252] hover:border-black/[0.18]"
                } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
              >
                <input
                  type="radio"
                  name={`${uid}-purchase_timeline`}
                  value={opt.key}
                  checked={active}
                  onChange={() => update("purchase_timeline", opt.key)}
                  className="sr-only"
                />
                <span className="text-xs font-medium leading-snug">{opt.label}</span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    active && hasPts ? "text-primary font-medium" : "text-[#737373]"
                  }`}
                >
                  {hasPts ? `+${opt.points}` : "0"}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 3. End-of-Call Client Mood (Mutually Exclusive) */}
      <fieldset className="space-y-2 border-0 p-0 m-0" disabled={disabled}>
        <legend className="text-xs font-medium text-[#171717] mb-2 block">
          End-of-call client mood
        </legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CLIENT_MOOD_OPTIONS.map((opt) => {
            const active = scoring.client_mood === opt.key;
            const hasPts = opt.points > 0;
            return (
              <label
                key={opt.key}
                className={`relative flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30 ${
                  active
                    ? hasPts
                      ? "border-primary bg-primary/[0.06] text-[#171717]"
                      : "border-[#171717]/40 bg-white text-[#171717]"
                    : "border-black/[0.08] bg-white text-[#525252] hover:border-black/[0.18]"
                } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
              >
                <input
                  type="radio"
                  name={`${uid}-client_mood`}
                  value={opt.key}
                  checked={active}
                  onChange={() => update("client_mood", opt.key)}
                  className="sr-only"
                />
                <span className="text-xs font-medium leading-snug">{opt.label}</span>
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    active && hasPts ? "text-primary font-medium" : "text-[#737373]"
                  }`}
                >
                  {hasPts ? `+${opt.points}` : "0"}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 4. Negative Signals / Disqualifiers */}
      <fieldset className="space-y-2 border-0 p-0 m-0" disabled={disabled}>
        <legend className="text-xs font-medium text-[#171717] mb-2 block">
          Negative signals
        </legend>
        <div className="space-y-2">
          {NEGATIVE_QUESTIONS.map((q) => {
            const isYes = Boolean(scoring[q.key]);
            const name = `${uid}-${q.key}`;
            return (
              <div
                key={q.key}
                className={`rounded-xl border px-3 py-2 bg-white transition-colors duration-150 ease-unslop ${
                  isYes ? "border-[#DC2626]/35 bg-[#FEF2F2]/60" : "border-black/[0.08]"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[#171717] leading-snug">
                    {q.label}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={q.label}
                    className="inline-flex items-center rounded-lg border border-black/[0.08] bg-[#F4F4F5] p-0.5 shrink-0"
                  >
                    <label
                      className={`relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-destructive/30 ${
                        isYes
                          ? "bg-[#DC2626] text-white shadow-sm"
                          : "text-[#525252] hover:text-[#171717]"
                      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                    >
                      <input
                        type="radio"
                        name={name}
                        value="yes"
                        checked={isYes}
                        onChange={() => update(q.key, true)}
                        className="sr-only"
                      />
                      <span>Yes</span>
                      <span className="font-mono tabular-nums text-[11px] opacity-90">
                        {q.points}
                      </span>
                    </label>
                    <label
                      className={`relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors duration-150 ease-unslop has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30 ${
                        !isYes
                          ? "bg-white text-[#171717] shadow-sm"
                          : "text-[#525252] hover:text-[#171717]"
                      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
                    >
                      <input
                        type="radio"
                        name={name}
                        value="no"
                        checked={!isYes}
                        onChange={() => update(q.key, false)}
                        className="sr-only"
                      />
                      <span>No</span>
                      <span className="font-mono tabular-nums text-[11px] text-[#737373]">0</span>
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </fieldset>

      {/* 5. Automatic No-Response Rule Info */}
      {showAutoNote && (
        <div className="rounded-xl border border-black/[0.08] bg-white px-3 py-2.5 flex items-start gap-2 text-xs text-[#525252]">
          <Info size={14} strokeWidth={1.5} className="text-[#737373] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5 leading-snug">
            <div className="font-medium text-[#171717]">Automatic call-history deductions</div>
            {isFrozen ? (
              <p className="text-[#737373]">
                Inactivity deductions are paused because this deal is marked Won or Delivered.
              </p>
            ) : inactivityPenalty < 0 ? (
              <p className="text-[#B45309] tabular-nums">
                Currently applying <span className="font-mono font-medium">{inactivityPenalty} pts</span> ({daysSinceResponse} days without customer response). Log a call with Contacted = Yes to restore.
              </p>
            ) : (
              <p className="text-[#737373] tabular-nums">
                No response 7 days (<span className="font-mono">-10</span>) · No response 30 days (<span className="font-mono">-20</span>) are calculated automatically from Activity Feed call history.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
