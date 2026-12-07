"use client";

import { Loader2, Share } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "@/lib/toast";

import { GlassSurface } from "@/components/glass/glass-surface";
import { BRAND } from "@/lib/brand";
import { TactileButton } from "@/components/glass/tactile";
import { Asset3D } from "@/components/visual/asset-3d";

type Env = { supported: boolean; ios: boolean; standalone: boolean };
const noop = () => () => {};
const SERVER: Env = { supported: false, ios: false, standalone: false };
let cached: Env | null = null;
function readEnv(): Env {
  if (cached) return cached;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  cached = { supported: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window, ios, standalone };
  return cached;
}

function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function deviceLabel() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "iPad";
  if (/Android/.test(ua)) return "Android phone";
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows computer";
  return "This device";
}

async function registration() {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing) return existing;
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  return navigator.serviceWorker.ready;
}

/** "Enable notifications on this phone", with the iPhone home-screen step first when needed. */
export function PushCard({ vapidKey }: { vapidKey: string | null }) {
  const env = useSyncExternalStore(noop, readEnv, () => SERVER);
  const [state, setState] = useState<"loading" | "on" | "off" | "blocked">("loading");
  const [busy, setBusy] = useState<"enable" | "test" | "disable" | null>(null);

  useEffect(() => {
    if (!env.supported) return;
    let live = true;
    (async () => {
      if (Notification.permission === "denied") return live && setState("blocked");
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (live) setState(sub && Notification.permission === "granted" ? "on" : "off");
    })().catch(() => live && setState("off"));
    return () => {
      live = false;
    };
  }, [env.supported]);

  async function enable() {
    if (!vapidKey) return void toast.error("Push keys are not set on the server yet. See the README.");
    setBusy("enable");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return void toast.error(permission === "denied" ? "Notifications are blocked for this site in the phone's settings" : "Notifications were not allowed");
      }
      const reg = await registration();
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) }));
      const res = await fetch("/api/notifications/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...sub.toJSON(), deviceLabel: deviceLabel() }),
      });
      if (!res.ok) throw new Error("save failed");
      setState("on");
      toast("Notifications are on for this phone");
    } catch {
      toast.error("Could not turn notifications on. Try again in a moment");
    } finally {
      setBusy(null);
    }
  }

  async function test() {
    setBusy("test");
    const res = await fetch("/api/notifications/test", { method: "POST" });
    setBusy(null);
    if (res.ok) toast("Test sent. It should arrive in a few seconds");
    else toast.error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "Could not send a test");
  }

  async function disable() {
    setBusy("disable");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/notifications/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState("off");
      toast("Notifications are off for this phone");
    } finally {
      setBusy(null);
    }
  }

  const needsHomeScreen = env.ios && !env.standalone;
  const button = "inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium disabled:opacity-60";

  return (
    <GlassSurface strong className="rounded-3xl p-5">
      <div className="flex items-start gap-4">
        <Asset3D name="bell" size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-title">Notifications on this phone</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {state === "on"
              ? "This phone gets reminders, quietly outside your quiet hours."
              : "Reminders for play, feeds, medicines and vaccines, on your lock screen."}
          </p>
        </div>
      </div>

      {needsHomeScreen ? (
        <div className="mt-4 rounded-2xl bg-surface-sunken p-4 text-sm">
          <p className="font-medium">On iPhone, add the app to your Home Screen first</p>
          <ol className="mt-2 grid list-decimal gap-1 pl-5 text-muted-foreground">
            <li>
              Tap <Share className="inline size-4 -translate-y-px" strokeWidth={1.5} aria-label="Share" /> in Safari&rsquo;s toolbar.
            </li>
            <li>Choose Add to Home Screen.</li>
            <li>Open {BRAND.name} from the Home Screen and come back here.</li>
          </ol>
        </div>
      ) : !env.supported ? (
        <p className="mt-4 text-sm text-muted-foreground">This browser can&rsquo;t receive notifications. Reminders still appear under the bell.</p>
      ) : state === "blocked" ? (
        <p className="mt-4 text-sm text-muted-foreground">Notifications are blocked for this site. Allow them in the browser or phone settings, then come back.</p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {state !== "on" ? (
            <TactileButton onClick={enable} disabled={busy !== null || state === "loading"} className={`${button} bg-primary text-primary-foreground`}>
              {busy === "enable" && <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />}
              Enable notifications on this phone
            </TactileButton>
          ) : (
            <>
              <TactileButton onClick={test} disabled={busy !== null} className={`${button} bg-primary text-primary-foreground`}>
                {busy === "test" && <Loader2 className="size-4 animate-spin" strokeWidth={1.5} />}
                Send test notification
              </TactileButton>
              <TactileButton onClick={disable} disabled={busy !== null} className={`${button} text-muted-foreground`}>
                Turn off
              </TactileButton>
            </>
          )}
        </div>
      )}
    </GlassSurface>
  );
}
