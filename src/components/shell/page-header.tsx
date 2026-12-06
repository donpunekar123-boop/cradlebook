import { cn } from "@/lib/utils";

export function PageHeader({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("flex min-h-14 items-end justify-between gap-4 pt-4 pb-8 lg:pt-0", className)}>
      <h1 className="text-headline sm:text-display">{title}</h1>
      {children}
    </header>
  );
}
