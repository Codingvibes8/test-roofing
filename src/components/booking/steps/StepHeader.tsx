import type { RefObject } from "react";

import { BOOKING_STEP_COUNT } from "@/lib/constants/booking-options";
import type { BookingStep } from "@/lib/validations/booking";

interface StepHeaderProps {
  step: BookingStep;
  title: string;
  description: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export function StepHeader({ step, title, description, headingRef }: StepHeaderProps) {
  return (
    <header>
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-700">
        Step {step} of {BOOKING_STEP_COUNT}
      </p>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mt-2 text-2xl font-bold leading-tight tracking-[-0.025em] text-ink-950 outline-none sm:text-3xl"
      >
        {title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-[15px]">
        {description}
      </p>
    </header>
  );
}
