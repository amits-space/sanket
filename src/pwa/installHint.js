// Chooses which PWA install hint to display on the Home screen ("prompt", "ios", or "none").
export function getInstallHint({ isStandalone, isIos, hasPrompt }) {
  if (isStandalone) {
    return "none";
  }
  if (hasPrompt) {
    return "prompt";
  }
  if (isIos) {
    return "ios";
  }
  return "none";
}
