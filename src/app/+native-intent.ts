/** Text shared from another app opens the "read a message" sheet. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try { if (new URL(path, 'orderpotha://app').hostname === 'expo-sharing') return '/sheet/paste?shared=1'; } catch { /* a normal path */ }
  return path;
}
