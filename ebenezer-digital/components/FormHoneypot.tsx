"use client";

import { forwardRef, useCallback, useEffect, useRef } from "react";
import { HONEYPOT_FIELD } from "@/lib/form-guard-fields";

/** Visually hidden field that humans never see or fill; bots often do. */
export const FormHoneypot = forwardRef<HTMLInputElement>(function FormHoneypot(_props, ref) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        left: "-10000px",
        top: "auto",
        width: 1,
        height: 1,
        overflow: "hidden",
      }}
    >
      <label>
        Leave this field empty
        <input
          ref={ref}
          type="text"
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </label>
    </div>
  );
});

/** Records when the form was first shown, for the server-side minimum fill time check. */
export function useFormStartedAt() {
  const startedAt = useRef(0);
  useEffect(() => {
    startedAt.current = Date.now();
  }, []);
  const get = useCallback(() => startedAt.current || Date.now(), []);
  const reset = useCallback(() => {
    startedAt.current = Date.now();
  }, []);
  return { get, reset };
}
