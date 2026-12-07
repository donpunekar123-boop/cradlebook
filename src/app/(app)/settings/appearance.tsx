"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Segmented } from "@/components/feeding/shared";

const OPTIONS = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];
const subscribe = () => () => {};

export function Appearance() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const current = mounted ? (theme ?? "system") : null;

  return (
    <Segmented label="Appearance" value={current} onChange={setTheme} options={OPTIONS} />
  );
}
