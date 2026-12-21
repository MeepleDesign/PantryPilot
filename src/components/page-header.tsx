import type { LucideIcon } from "lucide-react";

/**
 * Shared top-of-page heading: a tinted icon badge beside the title, with an
 * optional description and a trailing action (button, filters, etc). Keeps
 * primary pages visually consistent with the sidebar icon for that section.
 */
export function PageHeader({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-6 flex flex-wrap items-center justify-between gap-4 ${className ?? ""}`}>
      <div className="flex min-w-0 flex-1 basis-40 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand-dark">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
