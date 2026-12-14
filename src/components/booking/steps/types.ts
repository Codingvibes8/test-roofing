import type { RefObject } from "react";

import type { SlotAvailabilityMap } from "@/lib/booking/types";
import type { BookingDraft, FieldErrors } from "@/lib/validations/booking";

export interface StepBaseProps {
  draft: BookingDraft;
  errors: FieldErrors;
  update: (patch: Partial<BookingDraft>) => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export interface AvailabilityState {
  status: "idle" | "loading" | "ready" | "error";
  date: string | null;
  slots: SlotAvailabilityMap | null;
  message: string | null;
}

export interface StepScheduleProps extends StepBaseProps {
  availability: AvailabilityState;
  onRetryAvailability: () => void;
}
