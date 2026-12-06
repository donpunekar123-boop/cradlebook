import { getUnits } from "@/lib/prefs";
import { getViewer } from "@/lib/session";

import { UnitsBridge } from "./units-store";

/** Streams the parent's unit preference into the client store. Renders nothing. */
export async function UnitsSync() {
  const viewer = await getViewer();
  if (!viewer) return null;
  return <UnitsBridge units={await getUnits(viewer.id)} />;
}
