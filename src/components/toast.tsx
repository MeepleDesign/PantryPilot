"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Spinner } from "@/components/spinner";

type Variant = "success" | "error";
/** A button in the toast, e.g. Undo. The toast closes once `run` settles. */
type ToastAction = { label: string; run: () => Promise<void> };
type Toast = { id: number; message: string; variant: Variant; action?: ToastAction };

type ShowToast = (message: string, variant?: Variant, action?: ToastAction) => void;

const ToastContext = createContext<ShowToast | null>(null);

const DURATION_MS = 2800;
/** Long enough to read the message, change your mind and reach the button. */
const ACTION_DURATION_MS = 8000;

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback<ShowToast>((message, variant = "success", action) => {
    const id = nextId++;
    setToasts((prev) => [...prev, { id, message, variant, action }]);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 print:hidden"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const { id, message, variant, action } = toast;
  const [running, setRunning] = useState(false);
  const [held, setHeld] = useState(false);
  const started = useRef(false);

  // Don't time out while the action runs, or while it is hovered or focused.
  useEffect(() => {
    if (running || held) return;
    const timer = setTimeout(() => onDismiss(id), action ? ACTION_DURATION_MS : DURATION_MS);
    return () => clearTimeout(timer);
  }, [running, held, action, id, onDismiss]);

  async function runAction() {
    if (!action || started.current) return;
    started.current = true;
    setRunning(true);
    try {
      await action.run();
    } finally {
      onDismiss(id);
    }
  }

  return (
    <div
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={`animate-toast-in pointer-events-auto flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg ${
        variant === "success" ? "bg-foreground text-background" : "bg-danger text-danger-foreground"
      }`}
    >
      {variant === "success" ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <XCircle className="h-4 w-4 shrink-0" />
      )}
      <span className="min-w-0">{message}</span>
      {action && (
        <button
          type="button"
          disabled={running}
          onClick={runAction}
          className="-my-1 -mr-2 ml-2 flex shrink-0 items-center gap-1.5 rounded-md bg-background/15 px-3 py-1.5 font-semibold transition-colors hover:bg-background/25 disabled:cursor-wait"
        >
          {running && <Spinner className="h-3.5 w-3.5" />}
          {action.label}
        </button>
      )}
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}
