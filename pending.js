(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PendingResults = factory();
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";
  var key = "teamPendingResults.v2";
  function read(storage) {
    var value = JSON.parse(storage.getItem(key) || "[]");
    if (!Array.isArray(value)) throw new Error("Invalid pending results");
    return value;
  }
  function put(storage, account, result) {
    if (!account || !result.puzzleId) throw new Error("Missing result identity");
    var items = read(storage);
    var existing = items.find(function (item) { return item.account === account && item.puzzleId === result.puzzleId; });
    if (existing) {
      if (existing.attempts !== result.attempts || (existing.hints ?? 0) !== (result.hints ?? 0)) throw new Error("Conflicting pending result");
      return;
    }
    items.push({ account: account, puzzleId: result.puzzleId, attempts: result.attempts, ...(result.hints ? { hints: result.hints } : {}), status: "pending" });
    storage.setItem(key, JSON.stringify(items));
  }
  async function flush(storage, account, send) {
    var pending = read(storage).filter(function (item) { return item.account === account && item.status !== "expired" && item.status !== "conflict"; });
    for (var item of pending) {
      var response;
      try { response = await send({ puzzleId: item.puzzleId, attempts: item.attempts, ...(item.hints ? { hints: item.hints } : {}) }); }
      catch (_) { response = { status: 0 }; }
      var items = read(storage);
      var current = items.find(function (entry) { return entry.account === account && entry.puzzleId === item.puzzleId; });
      if (!current) continue;
      if (response.status === 200) items = items.filter(function (entry) { return entry !== current; });
      else if (response.status === 409 && (response.error === "expired" || response.error === "conflict")) current.status = response.error;
      else { current.status = "pending"; current.error = response.error || "unavailable"; }
      storage.setItem(key, JSON.stringify(items));
      if (response.status !== 200 && !(response.status === 409 && (response.error === "expired" || response.error === "conflict"))) break;
    }
    return read(storage).filter(function (item) { return item.account === account; });
  }
  return { read: read, put: put, flush: flush };
});