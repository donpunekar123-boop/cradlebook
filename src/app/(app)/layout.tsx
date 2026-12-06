import { BottomNav } from "@/components/shell/bottom-nav";
import { QuickAddProvider } from "@/components/shell/quick-add";
import { Sidebar } from "@/components/shell/sidebar";
import { UnitsSync } from "@/components/units/units-sync";
import { MoonlightStarfield } from "@/components/visual/moonlight-starfield";
import { Suspense } from "react";

/**
 * The signed-in shell. The frame itself is data-free: auth and profile checks happen
 * inside each page's Suspense boundary (and in proxy.ts), so it renders instantly.
 * The only data it streams is the parent's unit preference for the add sheet.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <QuickAddProvider>
      <MoonlightStarfield />
      <Sidebar />
      <div className="lg:pl-60 print:pl-0">
        <main className="mx-auto w-full max-w-5xl px-5 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[calc(env(safe-area-inset-bottom)+9rem)] sm:px-8 lg:px-12 lg:pt-10 lg:pb-20">
          {children}
        </main>
      </div>
      <BottomNav />
      <Suspense fallback={null}>
        <UnitsSync />
      </Suspense>
    </QuickAddProvider>
  );
}
