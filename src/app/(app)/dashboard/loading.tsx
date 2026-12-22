import { Skeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <div>
      <div className="on-deep -mx-4 -mt-6 mb-4 h-[30rem] animate-pulse rounded-b-[2rem] md:mx-0 md:mt-0 md:h-96 md:rounded-[2rem]" />
      <div className="mb-6 grid grid-cols-2 gap-3 md:gap-4">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <Skeleton className="mb-3 h-6 w-32" />
      <div className="flex gap-3 overflow-hidden md:gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-40 shrink-0 rounded-2xl md:w-48" />
        ))}
      </div>
    </div>
  );
}
