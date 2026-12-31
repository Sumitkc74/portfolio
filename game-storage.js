// Portfolio Quest save format: versioned {v, visited:[ids]}.
// Legacy plain arrays migrate; unknown ids/malformed saves are dropped.
(function () {
  "use strict";
  var SAVE_VERSION = 7;
  function parseVisited(raw, places) {
    var visited = {};
    try {
      var parsed = JSON.parse(raw || "[]");
      var ids = Array.isArray(parsed) ? parsed
        : (parsed && parsed.v <= SAVE_VERSION && Array.isArray(parsed.visited) ? parsed.visited : []);
      ids.forEach(function (id) {
        if (typeof id === "string" && id !== "mfa" &&
            places.some(function (p) { return p.id === id; })) visited[id] = true;
      });
    } catch (e) { visited = {}; }
    return visited;
  }
  function serializeVisited(visited) {
    return JSON.stringify({ v: SAVE_VERSION, visited: Object.keys(visited) });
  }
  window.QuestStorage = { SAVE_VERSION: SAVE_VERSION,
    parseVisited: parseVisited, serializeVisited: serializeVisited };
})();
