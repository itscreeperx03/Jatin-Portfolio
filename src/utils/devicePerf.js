/**
 * Shared lightweight hardware heuristic to reduce decorative particle counts,
 * canvas DPR, and blur effects on constrained or coarse-pointer devices.
 */
export function isLowPowerDevice() {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  const cores = navigator.hardwareConcurrency;
  const memory = navigator.deviceMemory;
  const saveData = navigator.connection?.saveData;
  const isSmallTouch =
    window.innerWidth <= 640 &&
    Boolean(window.matchMedia?.("(pointer: coarse)").matches);

  if (saveData) return true;
  if (typeof cores === "number" && cores <= 4) return true;
  if (typeof memory === "number" && memory <= 4) return true;
  return isSmallTouch;
}
