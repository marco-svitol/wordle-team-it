(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PuzzleCalendar = factory();
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";
  var dayMs = 86400000;
  var epoch = Date.UTC(2022, 0, 3);
  var formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome", calendar: "gregory", numberingSystem: "latn",
    year: "numeric", month: "2-digit", day: "2-digit"
  });

  function puzzleId(instant) {
    var parts = {};
    formatter.formatToParts(new Date(instant)).forEach(function (part) {
      if (part.type !== "literal") parts[part.type] = part.value;
    });
    return parts.year + "-" + parts.month + "-" + parts.day;
  }

  function index(id) {
    var parts = id.split("-").map(Number);
    return (Date.UTC(parts[0], parts[1] - 1, parts[2]) - epoch) / dayMs;
  }

  function idAt(index) {
    return new Date(epoch + index * dayMs).toISOString().slice(0, 10);
  }

  function nextMidnight(instant) {
    var start = new Date(instant).getTime();
    var today = puzzleId(start);
    var low = start, high = start + 26 * 60 * 60 * 1000;
    while (high - low > 1) {
      var middle = Math.floor((low + high) / 2);
      if (puzzleId(middle) === today) low = middle;
      else high = middle;
    }
    return high;
  }

  return { puzzleId: puzzleId, index: index, idAt: idAt, nextMidnight: nextMidnight };
});