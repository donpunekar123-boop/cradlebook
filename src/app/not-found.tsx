import Link from "next/link";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="text-headline italic">Not here</h1>
      <p className="mt-3 max-w-xs text-sm text-muted-foreground">That page doesn’t exist, or it has been removed.</p>
      <Link href="/" className="mt-8 text-sm text-link underline-offset-4 hover:underline">
        Back home
      </Link>
    </main>
  );
}
