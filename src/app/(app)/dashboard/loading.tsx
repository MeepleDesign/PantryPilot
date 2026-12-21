import { Skeleton, CardSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div>
      <div className="mb-6 rounded-2xl border border-brand/15 bg-gradient-to-br from-brand/10 via-surface to-accent/10 px-5 py-5 shadow-sm sm:px-6 sm:py-6">
        <Skeleton className="mb-2 h-3 w-36" />
        <Skeleton className="mb-2 h-7 w-52" />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-surface p-4 shadow-sm">
            <Skeleton className="mb-3 h-4 w-24" />
            <Skeleton className="mb-1.5 h-8 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardSkeleton key={i} lines={2} />
        ))}
      </div>
    </div>
  );
}
