"use client";

import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/spinner";

/**
 * Submit button for a <form action> or next/form <Form>: shows a spinner and
 * can't be pressed twice while the form is being sent. `icon` is swapped for
 * the spinner, so the button doesn't change width.
 */
export function SubmitButton({
  children,
  icon,
  className = "",
}: {
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`flex items-center disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      {pending ? <Spinner className="h-4 w-4 shrink-0" /> : icon}
      {children}
    </button>
  );
}
