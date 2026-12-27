// Included only in the Pages build. Both versions use the same URL and browser profile.
function selectRelease(legacy, current, now = Date.now) {
  const cutoff = Date.parse("2027-01-01T00:00:00+01:00");
  if (now() >= cutoff) return current;

  let timer;
  function check() {
    clearTimeout(timer);
    const remaining = cutoff - now();
    if (remaining > 0) {
      // setTimeout overflows beyond approximately 24 days.
      timer = setTimeout(check, Math.min(remaining, 86400000));
      return;
    }
    const game = document.querySelector("game-app");
    if (game?.gameStatus === "IN_PROGRESS" && (game.rowIndex || game.tileIndex)) {
      // The existing next-puzzle button reloads when the player finishes.
      return;
    }
    location.reload();
  }
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", check);
  timer = setTimeout(check, Math.min(86400000, Math.max(0, cutoff - now())));
  return legacy;
}
if (typeof module !== "undefined") module.exports = selectRelease;
