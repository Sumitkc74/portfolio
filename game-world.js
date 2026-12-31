// Portfolio Quest world data: categories/icons, buildings, chest spots,
// animals and the seeded RNG. Classic script (CSP: no modules/inline),
// loaded before game.js; game.js owns all mutable state.
(function () {
  "use strict";
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
var CATS = [
  { id: "school", label: "School" },
  { id: "work", label: "Work" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "certs", label: "Certs" },
  { id: "home", label: "Home" },
  { id: "contact", label: "Contact" }
];
// Build the category icon purely with createElementNS/setAttribute.
// The site enforces Trusted Types (blocks innerHTML) and its CSP blocks
// inline scripts, and DOMParser also counts as a Trusted Types sink here,
// so no string-to-DOM conversion is used anywhere in this file.
function svgEl(cat, color) {
  var NS = "http://www.w3.org/2000/svg";
  var defs = {
    school: [["path", { d: "M12 4 L22 9 L12 14 L2 9 Z" }], ["path", { d: "M6 11.5 V16 c0 1.5 2.7 3 6 3 s6-1.5 6-3 v-4.5" }], ["path", { d: "M22 9 v5" }]],
    work: [["rect", { x: "3", y: "7", width: "18", height: "12", rx: "2" }], ["path", { d: "M9 7 V5 a2 2 0 0 1 2-2 h2 a2 2 0 0 1 2 2 v2" }], ["path", { d: "M3 13 h18" }]],
    projects: [["path", { d: "M10 3 h4 v5 l4.5 9 a2 2 0 0 1-1.8 3 H7.3 a2 2 0 0 1-1.8-3 L10 8 Z" }], ["circle", { cx: "11", cy: "15", r: "1", fill: "COLOR", stroke: "none" }], ["circle", { cx: "14", cy: "17", r: "1", fill: "COLOR", stroke: "none" }]],
    skills: [["circle", { cx: "12", cy: "12", r: "3.2" }], ["path", { d: "M12 2.5 v3 M12 18.5 v3 M2.5 12 h3 M18.5 12 h3 M5.3 5.3 l2.1 2.1 M16.6 16.6 l2.1 2.1 M18.7 5.3 l-2.1 2.1 M7.4 16.6 l-2.1 2.1" }]],
    certs: [["path", { d: "M8 3 L12 9 L16 3" }], ["circle", { cx: "12", cy: "15", r: "5" }], ["path", { d: "M12 12.5 l0.9 1.8 2-0.3 -1.5 1.4 0.4 2 -1.8-0.9 -1.8 0.9 0.4-2 -1.5-1.4 2 0.3 Z", fill: "COLOR", stroke: "none" }]],
    home: [["path", { d: "M3 11 L12 3 L21 11" }], ["path", { d: "M5.5 9.5 V20 a1 1 0 0 0 1 1 h11 a1 1 0 0 0 1-1 V9.5" }], ["path", { d: "M10 20 v-5 h4 v5" }]],
    contact: [["rect", { x: "3", y: "6", width: "18", height: "12", rx: "2" }], ["path", { d: "M3 7 l9 6 9-6" }]]
  };
  var svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "17");
  svg.setAttribute("height", "17");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", color);
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  (defs[cat] || []).forEach(function (spec) {
    var el = document.createElementNS(NS, spec[0]);
    Object.keys(spec[1]).forEach(function (k) {
      el.setAttribute(k, spec[1][k] === "COLOR" ? color : spec[1][k]);
    });
    svg.appendChild(el);
  });
  return svg;
}
var ROOF = { school: "#b8543f", office: "#4a5a78", hall: "#c9a86a", house: "#8a5a3a", post: "#5a7a9a", workshop: "#6b4a2f", devworkshop: "#3454e0" };
var BLDG_H = { school: 56, office: 72, hall: 56, house: 48, post: 52, workshop: 56, devworkshop: 36 };
var BLDGS = [
  { bid: "cityu", cat: "school", shape: "school", label: "City University", x: 17, y: 11 },
  { bid: "bs", cat: "school", shape: "school", label: "Informatics College", x: 27, y: 11 },
  { bid: "aank", cat: "work", shape: "office", label: "Aankhijhyal Technologies", x: 27, y: 19 },
  { bid: "skills", cat: "skills", shape: "workshop", label: "Skills Center", x: 12, y: 19 },
  { bid: "certs", cat: "certs", shape: "hall", label: "Cert Hall", x: 8, y: 11 },
  { bid: "house", cat: "home", shape: "house", label: "My House", x: 19, y: 19 },
  { bid: "post", cat: "contact", shape: "post", label: "Contact", x: 36, y: 19 },
  // Bonus developer workshop: small (3 tiles wide), just east of the
  // spawn crossroads on the south side of Main Street. Not a quest
  // place: it never counts toward the 15.
  { bid: "devshop", cat: "projects", shape: "devworkshop", label: "Developer Workshop", x: 31, y: 16, w: 3 }
];
// Hidden treasure chest spots: tucked-away corners and edges, each
// clear of buildings, files, lamps, roads, ponds, and play anchors.
// A new spot is picked every time the quest is completed, never the
// same as the previous one.
var CHEST_SPOTS = [{ x: 42, y: 27 }, { x: 1, y: 1 }, { x: 42, y: 1 }, { x: 30, y: 27 }, { x: 16, y: 27 }, { x: 1, y: 14 }];
// Town animals: one of each species, original canvas-drawn sprites,
// spread across the map: dog north-west, bird north avenue, duck on
// the east pond, cat in the house garden, rabbit south-west, fox
// south-east. They wander gently around a home tile, never block
// the player, and
// can be petted/fed with Space or a tap when close. Positions are in
// world pixels; home/radius are in tiles.
var ANIMALS = [
  { kind: "cat", name: "Miso", species: "cat", home: [20, 15], radius: 2.2, speed: 13, color: "#e07b2a", note: "Miso the cat rolls over for a chin scratch, then supervises the garden like she owns it." },
  { kind: "dog", name: "Biscuit", species: "dog", home: [3, 9], radius: 2.6, speed: 17, color: "#b07a45", note: "Biscuit the dog wags his whole body, accepts a pat and a pretend biscuit, and looks very pleased." },
  { kind: "duck", name: "Puddle", species: "duck", home: [36, 9], radius: 2.8, speed: 11, color: "#2e7a5b", note: "Puddle the duck paddles closer for a few crumbs and gives a satisfied quack." },
  { kind: "bird", name: "Juniper", species: "bird", home: [22, 3], radius: 2.4, speed: 19, color: "#3454e0", note: "Juniper the bird hops in a circle, chirps twice, and takes a seed from your hand." },
  { kind: "rabbit", name: "Clover", species: "rabbit", home: [4, 26], radius: 2.6, speed: 15, color: "#9aa0ab", note: "Clover the rabbit nibbles a clover leaf and allows exactly one gentle ear rub." },
  { kind: "fox", name: "Ember", species: "fox", home: [38, 25], radius: 2.6, speed: 16, color: "#c95a24", note: "Ember the fox keeps a polite distance, takes the offered berry, and flicks her white-tipped tail." }
];
  window.QuestWorld = { mulberry32: mulberry32, CATS: CATS, svgEl: svgEl, ROOF: ROOF,
    BLDG_H: BLDG_H, BLDGS: BLDGS, CHEST_SPOTS: CHEST_SPOTS, ANIMALS: ANIMALS };
})();
