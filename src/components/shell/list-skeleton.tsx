import { Skeleton } from "@/components/ui/skeleton";

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-5 border-t border-hairline pt-6">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 bg-surface-sunken" />
      ))}
    </div>
  );
}
