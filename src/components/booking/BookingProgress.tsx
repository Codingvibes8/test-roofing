"use client";

import { Check } from "lucide-react";

import {
  BOOKING_STEPS,
  BOOKING_STEP_COUNT,
  type BookingStepDefinition,
} from "@/lib/constants/booking-options";
import type { BookingStep } from "@/lib/validations/booking";

interface BookingProgressProps {
  currentStep: BookingStep;
  maxReachableStep: BookingStep;
  onNavigate: (step: BookingStep) => void;
}

export function BookingProgress({
  currentStep,
  maxReachableStep,
  onNavigate,
}: BookingProgressProps) {
  const currentDefinition =
    BOOKING_STEPS.find((step) => step.id === currentStep) ?? BOOKING_STEPS[0];
  const progressPercent = Math.round((currentStep / BOOKING_STEP_COUNT) * 100);

  function stateFor(step: BookingStepDefinition): "complete" | "current" | "upcoming" {
    if (step.id < currentStep) return "complete";
    if (step.id === currentStep) return "current";
    return "upcoming";
  }

  return (
    <nav
      aria-label="Booking progress"
      className="sticky top-16 z-30 -mx-4 scroll-mt-36 border-y border-slate-200 bg-white/95 px-4 py-3 shadow-sm shadow-ink-950/5 backdrop-blur-md sm:mx-0 sm:rounded-2xl sm:border lg:top-[4.5rem]"
    >
      {/* Mobile: compact progress */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="shrink-0 text-xs font-bold text-ink-950">
            Step {currentStep} of {BOOKING_STEP_COUNT}
          </p>
          <p className="truncate text-xs font-medium text-slate-600">
            {currentDefinition.title}
          </p>
        </div>
        <div
          className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          aria-label={`Booking progress: ${progressPercent}%`}
        >
          <div
            className="h-full rounded-full bg-brand-600 transition-[width] duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Desktop: full stepper */}
      <ol className="hidden items-center gap-1 sm:flex">
        {BOOKING_STEPS.map((stepDefinition, index) => {
          const state = stateFor(stepDefinition);
          const isCurrent = state === "current";
          const isComplete = state === "complete";
          const canNavigate = !isCurrent && stepDefinition.id <= maxReachableStep;
          const isLast = index === BOOKING_STEPS.length - 1;

          return (
            <li
              key={stepDefinition.id}
              className={`flex min-w-0 items-center gap-1.5 ${isLast ? "flex-none" : "flex-1"}`}
            >
              <button
                type="button"
                onClick={() => {
                  if (canNavigate) onNavigate(stepDefinition.id);
                }}
                disabled={!canNavigate}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Step ${stepDefinition.id} of ${BOOKING_STEP_COUNT}: ${stepDefinition.title}${
                  isComplete ? " (completed)" : ""
                }`}
                className={`group flex shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 ${
                  canNavigate ? "cursor-pointer hover:bg-slate-50" : "cursor-default"
                } ${!isComplete && !isCurrent ? "opacity-55" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 font-mono text-[11px] font-bold transition-all duration-200 ${
                    isComplete
                      ? "border-brand-600 bg-brand-600 text-white group-hover:bg-brand-700"
                      : isCurrent
                        ? "border-brand-600 bg-white text-brand-700 ring-4 ring-brand-500/15"
                        : "border-slate-300 bg-white text-slate-500"
                  }`}
                >
                  {isComplete ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : stepDefinition.id}
                </span>
                <span
                  className={`hidden truncate text-xs font-semibold tracking-tight lg:block ${
                    isCurrent ? "text-ink-950" : isComplete ? "text-ink-800" : "text-slate-600"
                  }`}
                >
                  {stepDefinition.shortTitle}
                </span>
              </button>

              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={`h-px min-w-2 flex-1 transition-colors duration-300 ${
                    stepDefinition.id < currentStep ? "bg-brand-500" : "bg-slate-200"
                  }`}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
