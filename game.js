// Portfolio Quest v7 — classic top-down pixel-art style, built from scratch.
// The character is the pixel robot from Sumit's own portfolio hero
// (dark navy body, pale face screen, blue eyes, burnt-orange antenna bulb
// and hand), redrawn as a small game sprite. All buildings sit close to
// the spawn crossroads, each building type looks different, the player
// can never walk through a building, and the camera can be dragged to
// look around without moving the character. Dialogs are accessible
// HTML over the map (real heading, text, links and buttons), showing a
// short overview first and the full description only on "See details".
(function () {
  "use strict";

  var TILE = 16, COLS = 44, ROWS = 28, SCALE = 3;
  var WORLD_W = COLS * TILE, WORLD_H = ROWS * TILE;
  var GRASS = 0, PATH = 1, TREE = 2, WATER = 3, FLOWER = 4, ROCK = 5;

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
  // Work-yard soccer ball: a kickable toy, not scenery. It rolls with
  // friction, bounces off solid things, and never blocks the player.
  var BALL = { x: 11 * TILE + 8, y: 14 * TILE + 8, vx: 0, vy: 0, r: 5.5,
    homeX: 11 * TILE + 8, homeY: 14 * TILE + 8, angle: 0, stuckT: 0,
    lastKick: 0, lastBounce: 0, inWater: false, waterT: 0, splashAt: 0 };
  // Small goal at the east end of the work yard, mouth facing west
  // toward the ball's home spot. Posts bounce the ball; crossing the
  // line between them scores.
  var GOAL = { x: 14.6 * TILE, y0: 14 * TILE + 3, y1: 15 * TILE + 13, depth: 10 };
  var goalBannerUntil = 0, confetti = [];
  function bldgH(b) { return BLDG_H[b.shape]; }
  var MS_BODY = "• Master of Science in Computer Science, City University of Seattle\n• GPA 4.0 out of 4.0\n• Dean's List, Winter 2025 through Spring 2026\n• December 2026";
  var TA_BODY = "• Teaching Assistant, October 2025 to present\n• Maintained cloud and application environments for 6 to 7 graduate courses per quarter (AWS EC2, S3, Lambda; Python, React, machine learning) for 500+ students\n• Wrote setup scripts for five graduate-course AWS labs, cutting setup failures from about 12 to 2 per term\n• Fixed a grade-sync defect that re-synced grades for 250+ students within 24 hours";
  var AVAIL = new Date() >= new Date(2027, 0, 4) ? "available now" : "available from Jan 4, 2027";
  var PLACES = [
    { id: "ms", cat: "school", kind: "building", bid: "cityu", label: "City University · M.S.", x: 17, y: 11 },
    { id: "ta", cat: "work", kind: "building", bid: "cityu", label: "City University · TA", x: 17, y: 11 },
    { id: "bs", cat: "school", kind: "building", bid: "bs", label: "Informatics College", title: "B.S. Computing — Informatics College Pokhara", x: 27, y: 11,
      body: "• Bachelor of Science in Computing, Informatics College Pokhara\n• Graduated top of the cohort\n• Letter of Commendation and AAA Excellence Scholarship" },
    { id: "aank", cat: "work", kind: "building", bid: "aank", label: "Aankhijhyal Technologies", title: "Aankhijhyal Technologies — Software Engineer and Intern", x: 27, y: 19,
      body: "• Software Engineer, June 2023 to November 2024\n• Integrated three payment and booking REST APIs (eSewa, Khalti, reservations) into client PHP and Laravel platforms with server-side verification, saving about 5 hours per week\n• Cut page load times by approximately 40% across 5+ client sites\n• Delivered 15+ client platforms with Nepali and English content and owner-editable admin panels\n• Software Engineer Intern, September to November 2022\n• Deployed three client websites to production (live server, domain, SSL)\n• Built a local development setup with a sample database and guide, cutting project setup from about 3 hours to under 1 hour\n• Inquiry and booking forms that validated input and emailed owners.",
      link: "index.html", linkLabel: "See experience" },
    { id: "skills", cat: "skills", kind: "building", bid: "skills", label: "Skills Center", title: "Skills", x: 12, y: 19,
      body: "• Languages: Python, Java, C#, PHP, JavaScript, TypeScript, R, Dart, SQL, HTML, CSS\n• Frameworks: FastAPI, React, Next.js, Flutter, Node.js, Express, Laravel, Flask\n• AI and ML: RAG architecture, LangGraph multi-agent systems, recommender systems (TF-IDF, LSA), scikit-learn, LLM evaluation, Gemini API\n• Cloud and DevOps: AWS (EC2, S3, Lambda), Azure, Docker, GitHub Actions, REST APIs\n• Databases: MySQL, PostgreSQL, MongoDB, SQLite",
      link: "index.html", linkLabel: "See skills" },
    { id: "certs", cat: "certs", kind: "building", bid: "certs", label: "Cert Hall", title: "Certifications", x: 8, y: 11,
      body: "• Microsoft Certified: SQL AI Developer Associate\n• Microsoft Certified: Fabric Data Engineer Associate\n• Microsoft Certified: Azure Administrator Associate\n• Microsoft Certified: Azure AI Fundamentals\n• Microsoft Certified: Azure Data Fundamentals\n• Each badge on the main portfolio links to its verification page",
      link: "index.html#certifications", linkLabel: "See certifications" },
    { id: "house", cat: "home", kind: "building", bid: "house", label: "My House", title: "About Sumit", x: 19, y: 19,
      body: "• Software Engineer based in Seattle, WA, open to relocation and remote work\n• Builds production web platforms, payment and booking integrations, AWS cloud environments, and AI-powered systems\n• Focused on reliable, well-tested software that cuts manual work and improves performance\n• M.S. Computer Science Dec 2026, " + AVAIL },
    { id: "post", cat: "contact", kind: "building", bid: "post", label: "Contact", title: "Contact", x: 36, y: 19,
      linkedin: "https://www.linkedin.com/in/sumitkc74", github: "https://github.com/Sumitkc74",
      body: "• Email: sumitkc74@gmail.com\n• LinkedIn: https://www.linkedin.com/in/sumitkc74\n• GitHub: https://github.com/Sumitkc74\n• Open to opportunities, relocation, and remote work" },
    { id: "care", cat: "projects", kind: "file", label: "CarePolicyGuard", title: "CarePolicyGuard", x: 3, y: 3, demo: "https://carepolicyguard.sumitkc74.com.np", link: "carepolicyguard-case-study.html", linkLabel: "Case study", github: "https://github.com/Sumitkc74/CarePolicyGuard",
      body: "• Solo project\n• FastAPI rule-anchored multi-agent system checking EHR patient records against CMS Medicare coverage determinations (NCD and LCD) for prior-authorization reviews\n• 59 of 84 development cases decided correctly (v140), 25 referred for human review, with zero false approvals or denials, versus 41 of 84 deterministic (12 concepts) and 47 of 84 declarative (131 concepts)\n• Author-written synthetic cases, not clinical or held-out validation; weaker on a frozen external set (33 of 78 concordant, 3 of 14 false approvals) — full results in the case study\n• Uncertain cases defer to human review instead of guessing" },
    { id: "parallax", cat: "projects", kind: "file", label: "Parallax-Eval", title: "Parallax-Eval", x: 41, y: 16, link: "parallax-eval-case-study.html", linkLabel: "Case study", demo: "https://parallax-eval.sumitkc74.com.np", github: "https://github.com/Sumitkc74/Parallax-Eval",
      body: "• Solo project\n• Built a Flutter/FastAPI platform comparing English/Nepali model safety with Judge/Critic/Arbiter evaluation and statistical analysis\n• Benchmark v2 (200 prompts comprising 100 English–Nepali pairs, GLM judge): baseline harmful refusal 84% in both languages, unsafe compliance 12% English / 16% Nepali; with defences, harmful refusal rose to 100% English / 98% Nepali.\n• Optional lexical policy lookup (off by default) helps investigate safety differences across languages" },
    { id: "mealmate", cat: "projects", kind: "file", label: "MealMate.ai", title: "MealMate.ai", x: 3, y: 15, demo: "https://mealmate-ai.sumitkc74.com.np", github: "https://github.com/Sumitkc74/Mealmate.ai",
      body: "• Team project with Vishal Krishna Kumar and Thao Bui\n• React, Node.js, and FastAPI meal planning platform with a hybrid recipe recommender\n• Zero allergen violations across six assistant test scenarios; recommender ranked the expected recipe in the top five on every leave-one-out test across 64 recipes\n• Sumit's contribution: the RAG service, API connections, React pantry interface, and assistant integration" },
    { id: "drive", cat: "projects", kind: "file", label: "Learn to Drive", title: "Learn to Drive", x: 41, y: 22, link: "learn-to-drive-case-study.html", linkLabel: "Case study", demo: "https://learn-to-drive.sumitkc74.com.np", github: "https://github.com/Sumitkc74/learn_to_drive",
      body: "• Solo project\n• Driving-school platform for Nepal: 29 schools in the demo directory, enrollment, lesson booking, waitlists with 24-hour seat offers\n• 1,170 English/Nepali practice questions (live count, Dec 29, 2026), timed mock exams, Gemini tutor; Laravel and Flutter; 1,292 backend test methods, CI on SQLite and PostgreSQL 16\n• Practice mode with simulated payments" },
    { id: "ecovate", cat: "projects", kind: "file", label: "EcoVate", title: "EcoVate", x: 12, y: 25, demo: "https://ecovate.sumitkc74.com.np", github: "https://github.com/Sumitkc74/EcoVate-Insforge-x-Qoder-AI-Agent-Hackathon",
      body: "• Team hackathon project with Ayush Kumar Gupta, Sai Mani Ritish, and Namrata Mali\n• AI-powered circular-economy platform turning an item photo into a verified reuse plan through coordinated AI agents\n• Vision analysis, sustainability research, and DIY recommendations; completed projects are verified from a photo showing the server-issued challenge code before points are awarded\n• Sumit's contribution: the multi-agent coordination layer" },
    { id: "linguo", cat: "projects", kind: "file", label: "LinguoAI", title: "LinguoAI", x: 33, y: 3, github: "https://github.com/Sumitkc74/LinguoAI",
      body: "• Team project with Namrata Mali and Likhitha Lakshmi Gudivada\n• AI-powered language learning mobile app built with React Native (Expo) and Node.js and Express\n• Interactive speaking, listening, and reading curriculum\n• AI conversation partner with pronunciation feedback and adaptive progress tracking" },
    { id: "spam", cat: "projects", kind: "file", label: "Spam Detection", title: "AI-Powered Spam Detection", x: 27, y: 25, github: "https://github.com/Sumitkc74/Spam_Detection",
      body: "• Team project with Megha Narendra Simha, Sai Shruthi Sridhar, and Likhitha Lakshmi Gudivada\n• SMS spam classification system comparing six classifiers using Bag-of-Words and TF-IDF text features\n• Linear SVM selected at 98.2% accuracy on an 80/20 held-out test split (random_state=42) of the spam.csv SMS dataset (5,572 messages; 5,169 after deduplication), with the best precision and recall balance" }
  ];
  // Bonus project, exclusive to the game: the game itself. Kept out of
  // PLACES and QUEST_ORDER on purpose, so the quest stays 15 places;
  // nearestPlace still considers it so Space/tap/prompt work the same.
  var BONUS = { id: "devshop", cat: "projects", kind: "building", bid: "devshop", bonus: true,
    label: "Developer Workshop", title: "Developer Workshop — Portfolio Quest", x: 31, y: 16,
    source: "https://github.com/Sumitkc74/portfolio/blob/main/game.js",
    body: "• Bonus project, exclusive to this game — it does not count toward the 15 quest places\n• Framework-free canvas town: keyboard and touch movement, drag/pinch camera, day and night, animals, playgrounds, a kickable soccer ball, and progress that survives refresh\n• Layout changes are checked with a breadth-first reachability pass from spawn, so no building front, file, or playground can be walled off by scenery\n• The site's Trusted Types and CSP rules block innerHTML and inline scripts, so every DOM node here is built with createElement and textContent\n• Optional: try the short debugging puzzle below — it does not count toward the 15 quest places, and the reasoning behind it is explained after you answer" };
  // Quest order for the guide arrow: home first, then straight to a
  // standout project (MealMate.ai, the nearer of the standout projects
  // to the house), the remaining projects, then education, jobs,
  // certificates and skills, with contact last. Visiting itself stays
  // free: the order only steers the arrow.
  var QUEST_ORDER = ["house", "mealmate", "parallax", "care", "drive", "ecovate", "linguo", "spam", "bs", "aank", "ms", "ta", "certs", "skills", "post"];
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
  ANIMALS.forEach(function (a, i) {
    a.x = a.home[0] * TILE + 8; a.y = a.home[1] * TILE + 8;
    a.tx = a.x; a.ty = a.y; a.wait = 0.6 + i * 0.7; a.dir = i % 2 ? -1 : 1;
    a.phase = i * 1.37; a.moving = false; a.happyUntil = 0; a.followUntil = 0; a.returning = false;
  });
  function placeById(id) {
    for (var i = 0; i < PLACES.length; i++) if (PLACES[i].id === id) return PLACES[i];
    return null;
  }
  // Short overviews shown first; the full description only on "See details".
  var OVERVIEWS = {
    ms: "M.S. in Computer Science at City University of Seattle — 4.0 GPA, Dean's List, December 2026.",
    ta: "Teaching Assistant at City University of Seattle since October 2025 — cloud environments for 500+ students.",
    bs: "B.S. in Computing at Informatics College Pokhara — top of the cohort, Letter of Commendation, AAA Excellence Scholarship.",
    aank: "Software Engineer and Intern at Aankhijhyal Technologies — payment integrations, 15+ client platforms, about 40% faster pages.",
    skills: "Languages, frameworks, AI and ML, cloud, and databases — RAG, LangGraph multi-agent systems, AWS, and more.",
    certs: "Five Microsoft certifications: SQL AI Developer, Fabric Data Engineer, Azure Administrator, Azure AI Fundamentals, Azure Data Fundamentals.",
    house: "Software Engineer in Seattle, open to relocation and remote work.",
    post: "Open to opportunities, relocation, and remote work. Email sumitkc74@gmail.com, or use the buttons below to reach out directly.",
    devshop: "A portfolio list can describe projects, but it cannot show how I handle interaction, state, and edge cases. I built this town as a framework-free canvas game with keyboard, touch, camera pan and zoom, persistent progress, animals, playgrounds, and a kickable ball. The result is a work sample you are already using, with the source linked below.",
    // Project overviews: exactly three short sentences each — the
    // problem, what was built, and the result — using only facts from
    // the full descriptions below and the main portfolio cards.
    care: "Prior-authorization reviews must check patient records against Medicare coverage rules without approving cases the evidence does not support. I built a FastAPI multi-agent system that checks EHR records against CMS NCD and LCD determinations and defers uncertain cases to human review. It made 59 correct decisions on 84 author-written synthetic development cases (v140), referred 25 for human review, with zero false approvals or denials, versus 41 of 84 deterministic (12 concepts) and 47 of 84 declarative (131 concepts).",
    parallax: "Model safety can differ between languages, so English-only testing can miss how a model responds in Nepali. I built a Flutter/FastAPI platform comparing English/Nepali model safety with Judge/Critic/Arbiter evaluation and statistical analysis, plus optional lexical policy lookup (off by default) to investigate safety differences across languages. Benchmark v2 (200 prompts comprising 100 English–Nepali pairs, GLM judge): baseline harmful refusal 84% in both languages, unsafe compliance 12% English / 16% Nepali; with defences, harmful refusal rose to 100% English / 98% Nepali.",
    mealmate: "Planning meals around what is already in the pantry takes time and can waste ingredients. With my team, I built a React, Node.js and FastAPI platform with a hybrid recipe recommender and Gemini cooking assistance, including my RAG service and pantry interface work. It recorded zero allergen violations across six assistant test scenarios, and its recommender ranked the expected recipe in the top five on every leave-one-out test across 64 recipes.",
    drive: "Learners, driving schools and admins need one place for exam practice, scheduling and student records. I built a Laravel and Flutter platform with English and Nepali timed mock exams, a Gemini tutor for follow-up questions, school enrollment, and lesson booking handling cancellations and time-limited seat offers to waitlisted learners. It now runs in clearly labelled practice mode with simulated payments.",
    ecovate: "People often do not know whether an item can be reused or how to turn it into something useful. With my team, I built a hackathon platform that turns an item photo into a reuse plan through coordinated AI agents for vision analysis, sustainability research and DIY recommendations. Completed projects are verified from a photo showing the server-issued challenge code before points are awarded.",
    linguo: "Language learners need speaking, listening and reading practice with feedback. With my team, I built a React Native and Node.js app with an interactive curriculum, an AI conversation partner, pronunciation feedback and adaptive progress tracking. The result is a mobile tutor learners can practice with through conversation.",
    spam: "SMS spam filters need to catch unwanted messages without blocking legitimate ones. With my team, I compared six classifiers using Bag-of-Words and TF-IDF text features. A Linear SVM was selected at 98.2% accuracy on an 80/20 held-out test split (random_state=42) of the spam.csv SMS dataset (5,572 messages; 5,169 after deduplication), with the best precision and recall balance."
  };
  function dialogFor(entry) {
    if (entry.bid === "cityu") {
      return { title: "City University of Seattle — M.S. and Teaching Assistant",
        overview: "City University of Seattle — M.S. in Computer Science (4.0 GPA, December 2026) and Teaching Assistant since October 2025.",
        body: "Degree\n" + MS_BODY + "\n\nTeaching Assistant\n" + TA_BODY,
        link: "index.html", linkLabel: "See experience" };
    }
    return { title: entry.title, overview: OVERVIEWS[entry.id] || entry.body,
      body: entry.body, link: entry.link, linkLabel: entry.linkLabel, demo: entry.demo, github: entry.github,
      source: entry.source, linkedin: entry.linkedin, contact: entry.id === "post", bonus: !!entry.bonus };
  }

  // ---- Map ----
  var grid = [];
  for (var y = 0; y < ROWS; y++) { grid[y] = []; for (var x = 0; x < COLS; x++) grid[y][x] = GRASS; }
  // Full sprite footprint of a building: 5 tiles wide, from its roof top
  // row down to its centre row. Scatter keeps clear of it plus the front
  // row, and the player can never walk through it.
  function topTile(b) { return Math.floor((b.y * TILE + 16 - bldgH(b)) / TILE); }
  function bldgHalf(b) { return Math.floor((b.w || 5) / 2); }
  function inFootprint(b, tx, ty) {
    var half = bldgHalf(b);
    if (tx < b.x - half || tx > b.x + half || ty < topTile(b) || ty > b.y) return false;
    if (ty === topTile(b)) {
      // The top row is only a thin strip of roof at its bottom edge on
      // flat roofs (4–8 px), so the whole row looks like open ground
      // behind the building and stays walkable. Stepped and pitched
      // roofs narrow toward the top, so only their top-row corner tiles
      // look open; the middle columns stay solid up there.
      if (b.shape === "hall" || b.shape === "house") return tx !== b.x - half && tx !== b.x + half;
      return false;
    }
    return true;
  }
  // Scatter keeps a full tile of open ground around every building, so
  // no tree, rock, or flower ever sits right against a building surface
  // and pinches shut the way around it.
  function nearBuilding(x, y) {
    for (var i = 0; i < BLDGS.length; i++) {
      var b = BLDGS[i];
      if (x >= b.x - bldgHalf(b) - 1 && x <= b.x + bldgHalf(b) + 1 && y >= topTile(b) - 1 && y <= b.y + 2) return true;
    }
    return false;
  }
  function onFile(x, y) {
    for (var i = 0; i < PLACES.length; i++) {
      var p = PLACES[i];
      if (p.kind === "file" && p.x === x && p.y === y) return true;
    }
    return false;
  }
  for (var px = 0; px < COLS; px++) grid[13][px] = PATH;
  for (var px = 0; px < COLS; px++) grid[21][px] = PATH; // south street
  for (var py = 0; py < ROWS; py++) grid[py][22] = PATH;
  function pond(cx, cy, rx, ry) {
    for (var ty = 0; ty < ROWS; ty++) for (var tx = 0; tx < COLS; tx++) {
      if (grid[ty][tx] !== GRASS) continue;
      var dx = (tx - cx) / rx, dy = (ty - cy) / ry;
      if (dx * dx + dy * dy <= 1) grid[ty][tx] = WATER;
    }
  }
  pond(36, 9, 4, 2.5); // moved east so columns 30-31 stay open beside Informatics
  pond(6, 19, 2.5, 2.0); // moved west so column 9 stays open beside the workshop
  var rand = mulberry32(23);
  // Keep a clear ring of open grass around every lake, so the player can
  // always pass beside the water without squeezing through trees or rocks.
  function nearWater(tx, ty) {
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var nx = tx + dx, ny = ty + dy;
      if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && grid[ny][nx] === WATER) return true;
    }
    return false;
  }
  // Open lanes between the buildings: the front sidewalks along both
  // streets, the gaps between neighbouring plots, and the house-aank gap.
  // Scatter never blocks these, so the way between any two buildings
  // always stays open. Every building stands north of its street, front
  // yard on the sidewalk row, road beyond it.
  function onLane(tx, ty) {
    if (ty === 12 && tx >= 5 && tx <= 30) return true; // north front sidewalk
    if (ty === 20 && tx >= 9 && tx <= 39) return true; // south front sidewalk
    if ((tx === 12 || tx === 13) && ty >= 8 && ty <= 12) return true; // certs-cityu gap
    if ((tx === 21 || tx === 23) && ty >= 8 && ty <= 12) return true; // cityu-bs gap beside the avenue
    if (tx === 23 && ty >= 16 && ty <= 20) return true; // house-aank gap
    return false;
  }
  // Yard plots: each building gets its own ground beside the road.
  // Schools get playgrounds, the workshop a work yard, the house a
  // garden, and the hall and post office paved courtyards. Plots are
  // drawn ground, never block, and scatter keeps clear of them.
  var PLOTS = [
    { bid: "certs", x0: 6, y0: 4, x1: 10, y1: 7, ground: "#b8b0a0", kind: "court" },
    { bid: "cityu", x0: 14, y0: 4, x1: 20, y1: 7, ground: "#e0c98f", kind: "play", name: "Classic playground" },
    { bid: "bs", x0: 24, y0: 4, x1: 30, y1: 7, ground: "#e0c98f", kind: "play", name: "Adventure playground" },
    // Third playground across the south street from Aankhijhyal and
    // Contact, clear of the Spam Detection file (27,25), the fox
    // (38,25), and the treasure spot (30,27). Scatter and animals
    // keep out via onPlot.
    { bid: "park", x0: 30, y0: 22, x1: 36, y1: 25, ground: "#e0c98f", kind: "play", name: "Park playground" },
    { bid: "skills", x0: 10, y0: 14, x1: 14, y1: 15, ground: "#b09a72", kind: "work" },
    { bid: "house", x0: 17, y0: 14, x1: 21, y1: 16, ground: null, kind: "garden" },
    { bid: "post", x0: 34, y0: 14, x1: 38, y1: 15, ground: "#b8b0a0", kind: "court" }
  ];
  // Playable items: three playgrounds, three games each.
  // Classic (City University): swings, slide, seesaw.
  // Adventure (Informatics): spring rider, monkey bars, trampoline.
  // Park (south street, by Aankhijhyal/Contact): roundabout, basketball, hopscotch.
  // Benches sit in the other yards and courtyards. Items never block;
  // they are entered with Space/tap like places.
  var PLAY_ITEMS = [];
  PLOTS.forEach(function (p) {
    var ox = p.x0 * TILE, oy = p.y0 * TILE;
    if (p.kind === "play" && p.bid === "cityu") {
      var sx = ox + 8, sy = oy + 10;
      PLAY_ITEMS.push({ type: "swing", label: "Swings", plot: p, seat: 0, pivotX: sx + 5, pivotY: sy + 2, seatTop: sy + 8 });
      PLAY_ITEMS.push({ type: "swing", label: "Swings", plot: p, seat: 1, pivotX: sx + 14, pivotY: sy + 2, seatTop: sy + 8 });
      PLAY_ITEMS.push({ type: "slide", label: "Slide", plot: p, ox: ox + 48, oy: oy + 14 });
      var px = ox + 80, py = oy + 40;
      PLAY_ITEMS.push({ type: "seesaw", label: "Seesaw", plot: p, pivotX: px + 5, pivotY: py });
    } else if (p.kind === "play" && p.bid === "bs") {
      PLAY_ITEMS.push({ type: "springrider", label: "Spring rider", plot: p, cx: ox + 22, cy: oy + 32 });
      PLAY_ITEMS.push({ type: "monkeybars", label: "Monkey bars", plot: p, cx: ox + 56, cy: oy + 24 });
      PLAY_ITEMS.push({ type: "trampoline", label: "Trampoline", plot: p, cx: ox + 90, cy: oy + 34 });
    } else if (p.kind === "play") {
      PLAY_ITEMS.push({ type: "roundabout", label: "Roundabout", plot: p, cx: ox + 22, cy: oy + 34 });
      PLAY_ITEMS.push({ type: "basketball", label: "Basketball hoop", plot: p, cx: ox + 56, cy: oy + 26 });
      PLAY_ITEMS.push({ type: "hopscotch", label: "Hopscotch", plot: p, cx: ox + 90, cy: oy + 34 });
    } else if (p.kind === "work") {
      PLAY_ITEMS.push({ type: "bench", plot: p, bx: ox + 42, seatTop: oy + 17 });
    } else if (p.kind === "garden") {
      PLAY_ITEMS.push({ type: "bench", plot: p, bx: ox + 18, seatTop: oy + 19 });
    } else if (p.kind === "court") {
      PLAY_ITEMS.push({ type: "bench", plot: p, bx: ox + 16, seatTop: oy + 5 });
    }
  });
  var playing = null; // { item, t0, side } while riding or sitting
  function playSeconds() { return playing ? (performance.now() - playing.t0) / 1000 : 0; }
  function swingAngle() { return reducedMotion ? 0 : 0.9 * Math.sin(playSeconds() * 2.8); }
  function seesawAngle() { return reducedMotion ? 0 : 0.16 * Math.sin(playSeconds() * 2.2); }
  function playAnchor(it) {
    if (it.type === "swing") return { x: it.pivotX, y: it.seatTop - 4 };
    if (it.type === "seesaw") return { x: it.pivotX, y: it.pivotY - 8 };
    if (it.type === "bench") return { x: it.bx, y: it.seatTop - 4 };
    if (it.type === "slide") return { x: it.ox + 6, y: it.oy + 6 };
    return { x: it.cx, y: it.cy };
  }
  function riderPos() {
    if (!playing) return null;
    var it = playing.item;
    if (it.type === "swing") {
      var a = swingAngle();
      return { x: it.pivotX + 6 * Math.sin(a), y: it.pivotY + 6 * Math.cos(a) - 4 };
    }
    if (it.type === "seesaw") {
      var b = seesawAngle(), s = playing.side;
      return { x: it.pivotX + s * 12 * Math.cos(b), y: it.pivotY + s * 12 * Math.sin(b) - 8 };
    }
    if (it.type === "bench") return { x: it.bx, y: it.seatTop - 4 };
    if (it.type === "roundabout") {
      // Ride the edge, not the centre: the robot stands on a handle
      // (radius 8, same as the disc's handles) and is carried around
      // the disc as it spins.
      var th = reducedMotion ? 0 : playSeconds() * 2.5;
      return { x: it.cx + 8 * Math.cos(th), y: it.cy + 8 * Math.sin(th) };
    }
    if (it.type === "springrider") {
      if (reducedMotion) return { x: it.cx, y: it.cy - 5 };
      var sp = playSeconds() * 5.2;
      return { x: it.cx + Math.sin(sp) * 2, y: it.cy - 5 - Math.abs(Math.sin(sp)) * 3 };
    }
    if (it.type === "monkeybars") {
      // Hanging pose: head just below the rungs (cy-19), feet at
      // about cy+6, clear of the ground at cy+12.
      if (reducedMotion) return { x: it.cx, y: it.cy - 2 };
      var mb = Math.sin(playSeconds() * 1.7);
      return { x: it.cx + mb * 14, y: it.cy - 2 + Math.abs(Math.sin(playSeconds() * 3.4)) * 1.5 };
    }
    if (it.type === "basketball") {
      if (reducedMotion) return { x: it.cx - 11, y: it.cy + 9 };
      var bt = playSeconds() % 1.8;
      var jump = bt < 0.45 ? Math.sin(bt / 0.45 * Math.PI) * 5 : 0;
      return { x: it.cx - 11, y: it.cy + 9 - jump };
    }
    if (it.type === "hopscotch") {
      var cells = [[0, 10], [-6, 3], [6, 3], [0, -4], [-6, -11], [6, -11], [0, -4], [6, 3], [-6, 3], [0, 10]];
      if (reducedMotion) return { x: it.cx, y: it.cy + 4 };
      var ht = playSeconds() * 2.1, hi = Math.floor(ht) % cells.length, hf = ht - Math.floor(ht);
      var ha = cells[hi], hb = cells[(hi + 1) % cells.length];
      return {
        x: it.cx + ha[0] + (hb[0] - ha[0]) * hf,
        y: it.cy + ha[1] + (hb[1] - ha[1]) * hf - Math.sin(hf * Math.PI) * 5
      };
    }
    if (it.type === "trampoline") {
      if (reducedMotion) return { x: it.cx, y: it.cy - 4 };
      return { x: it.cx, y: it.cy - 4 - Math.abs(Math.sin(playSeconds() * 3.4)) * 15 };
    }
    var t = Math.min(playSeconds() / 1.1, 1), e = t * t;
    return { x: it.ox + 11 + 10 * e, y: it.oy - 5 + 10 * e };
  }
  function nearestPlayItem(maxDist) {
    var best = null, bestDist = 1e9;
    PLAY_ITEMS.forEach(function (it) {
      var a = playAnchor(it);
      var d = Math.hypot(a.x - player.x, a.y - player.y);
      if (d < bestDist) { bestDist = d; best = it; }
    });
    return bestDist <= maxDist ? best : null;
  }
  function mountPlay(it) {
    var side = 1;
    if (it.type === "seesaw") side = player.x < it.pivotX ? -1 : 1;
    playing = { item: it, t0: performance.now(), side: side };
    var rest = playAnchor(it);
    if (it.type === "seesaw") rest = { x: it.pivotX + side * 12, y: it.pivotY - 8 };
    player.x = rest.x; player.y = rest.y; player.facing = "down"; player.moving = false;
    if (SFX[it.type]) SFX[it.type](); else SFX.mount();
  }
  function stopPlaying() {
    if (playing) { var r = riderPos(); if (r) { player.x = r.x; player.y = r.y; } }
    playing = null;
    SFX.click();
  }
  // Fireflies: only at night, drifting over open ground and blinking.
  // Positions are seeded, so the same fireflies return every visit.
  var FIREFLIES = null;
  function buildFireflies() {
    var r = mulberry32(99), out = [], guard = 0;
    while (out.length < 14 && guard++ < 2000) {
      var tx = Math.floor(r() * COLS), ty = Math.floor(r() * ROWS);
      var t = grid[ty][tx];
      if (t !== GRASS && t !== PATH && t !== FLOWER) continue;
      out.push({
        bx: tx * TILE + 8 + Math.floor(r() * 9) - 4,
        by: ty * TILE + 8 + Math.floor(r() * 9) - 4,
        rx: 6 + r() * 12, ry: 4 + r() * 8,
        sp: 0.3 + r() * 0.4, ph: r() * Math.PI * 2,
        bf: 0.8 + r() * 1.2, bp: r() * Math.PI * 2
      });
    }
    return out;
  }
  function onPlot(tx, ty) {
    for (var i = 0; i < PLOTS.length; i++) {
      var p = PLOTS[i];
      if (tx >= p.x0 && tx <= p.x1 && ty >= p.y0 && ty <= p.y1) return true;
    }
    return false;
  }
  // Lampposts line every road at equal 8-tile spacing: Main Street on
  // its north sidewalk, South Street on its north sidewalk, and the
  // avenue on its west side (one east-side lamp where the house stands).
  // At night their heads glow and each casts a pool of light.
  var LAMPS = [
    { x: 2, y: 12 }, { x: 10, y: 12 }, { x: 18, y: 12 }, { x: 26, y: 12 }, { x: 34, y: 12 }, { x: 42, y: 12 },
    { x: 2, y: 20 }, { x: 10, y: 20 }, { x: 18, y: 20 }, { x: 26, y: 20 }, { x: 34, y: 20 }, { x: 42, y: 20 },
    { x: 21, y: 2 }, { x: 21, y: 10 }, { x: 23, y: 18 }, { x: 21, y: 26 }
  ];
  function nearLamp(tx, ty) {
    for (var i = 0; i < LAMPS.length; i++) {
      if (Math.abs(LAMPS[i].x - tx) <= 1 && Math.abs(LAMPS[i].y - ty) <= 1) return true;
    }
    return false;
  }
  // Every blocking obstacle keeps a gap around it: no tree or rock ever
  // spawns touching another tree or rock, so there is always a way
  // through between any two obstacles. Flowers do not block and are
  // exempt.
  function nearObstacle(tx, ty) {
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      var nx = tx + dx, ny = ty + dy;
      if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && (grid[ny][nx] === TREE || grid[ny][nx] === ROCK)) return true;
    }
    return false;
  }
  function scatter(tile, count) {
    var placed = 0, guard = 0;
    while (placed < count && guard++ < 8000) {
      var tx = Math.floor(rand() * COLS), ty = Math.floor(rand() * ROWS);
      if (grid[ty][tx] !== GRASS || nearBuilding(tx, ty) || onFile(tx, ty) || nearWater(tx, ty) || onLane(tx, ty) || onPlot(tx, ty) || nearLamp(tx, ty) || CHEST_SPOTS.some(function (s) { return s.x === tx && s.y === ty; })) continue;
      if ((tile === TREE || tile === ROCK) && nearObstacle(tx, ty)) continue;
      if (Math.max(Math.abs(tx - 22), Math.abs(ty - 13)) <= 2) continue;
      grid[ty][tx] = tile; placed++;
    }
  }
  scatter(TREE, 70); scatter(ROCK, 16); scatter(FLOWER, 60);
  function buildingAt(tx, ty) {
    for (var i = 0; i < BLDGS.length; i++) if (inFootprint(BLDGS[i], tx, ty)) return BLDGS[i];
    return null;
  }
  function isBlocked(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
    var t = grid[ty][tx];
    if (t === TREE || t === WATER || t === ROCK) return true;
    if (buildingAt(tx, ty)) return true;
    return false;
  }
  function collides(px, py) {
    var hw = 5, vt = 6, vb = 6;
    return hit(px - hw, py - vt) || hit(px + hw, py - vt) || hit(px - hw, py + vb) || hit(px + hw, py + vb);
    function hit(x, y) {
      var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
      if (grid[ty][tx] === WATER) return false; // ponds are swimmable
      return isBlocked(tx, ty);
    }
  }
  function onWater() {
    var tx = Math.floor(player.x / TILE), ty = Math.floor(player.y / TILE);
    return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && grid[ty][tx] === WATER;
  }

  // ---- Sound: tiny WebAudio synth, no audio files (nothing for the
  // site's security rules to block). Sounds are event-only, never a
  // loop, and the Sound button mutes them.
  var reducedMotion = false;
  try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var audioCtx = null, noiseBuf = null, soundOn = true;
  try { soundOn = localStorage.getItem("portfolioQuestSound") !== "0"; } catch (e) {}
  function unlockAudio() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) {}
  }
  function tone(freq, start, dur, type, vol, endFreq) {
    if (!soundOn) return;
    unlockAudio();
    if (!audioCtx) return;
    try {
      var t = audioCtx.currentTime + (start || 0);
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) {}
  }
  function noiseHit(dur, vol, cutoff) {
    if (!soundOn) return;
    unlockAudio();
    if (!audioCtx) return;
    try {
      if (!noiseBuf) {
        noiseBuf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.3), audioCtx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      var src = audioCtx.createBufferSource(); src.buffer = noiseBuf;
      var f = audioCtx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff || 1200;
      var g = audioCtx.createGain(); var t = audioCtx.currentTime;
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(g); g.connect(audioCtx.destination);
      src.start(t); src.stop(t + dur);
    } catch (e) {}
  }
  var SFX = {
    visit: function () { tone(523.25, 0, 0.18, "sine", 0.15); tone(783.99, 0.09, 0.25, "sine", 0.15); },
    chest: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.1, 0.3, "triangle", 0.16); }); },
    reward: function () { [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.09, 0.28, "triangle", 0.16); }); },
    mail: function () { tone(880, 0, 0.12, "sine", 0.14); tone(1174.66, 0.08, 0.18, "sine", 0.14); },
    click: function () { tone(1200, 0, 0.05, "square", 0.05); },
    mount: function () { tone(300, 0, 0.16, "sine", 0.14, 700); },
    kick: function () { tone(190, 0, 0.12, "sine", 0.2, 70); noiseHit(0.06, 0.08, 900); },
    bounce: function (speed) { tone(150, 0, 0.09, "sine", Math.min(0.16, 0.04 + speed / 900), 80); },
    splash: function () { noiseHit(0.3, 0.12, 1200); },
    goal: function () { noiseHit(0.35, 0.08, 3200); [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, 0.08 + i * 0.09, 0.32, "triangle", 0.16); }); },
    open: function () { tone(659.25, 0, 0.12, "sine", 0.1); tone(987.77, 0.06, 0.16, "sine", 0.09); },
    close: function () { tone(987.77, 0, 0.1, "sine", 0.08); tone(659.25, 0.05, 0.14, "sine", 0.08); },
    page: function () { noiseHit(0.08, 0.05, 2400); },
    demo: function () { tone(587.33, 0, 0.12, "sine", 0.12); tone(880, 0.08, 0.2, "sine", 0.12); },
    step: function () { noiseHit(0.05, 0.035, 700); },
    quest: function () { tone(523.25, 0, 0.1, "triangle", 0.1); tone(659.25, 0.07, 0.16, "triangle", 0.1); },
    zoomIn: function () { tone(700, 0, 0.1, "sine", 0.07, 1050); },
    zoomOut: function () { tone(1050, 0, 0.1, "sine", 0.07, 700); },
    night: function () { tone(880, 0, 0.18, "sine", 0.09, 440); },
    day: function () { tone(440, 0, 0.18, "sine", 0.09, 880); },
    share: function () { tone(783.99, 0, 0.12, "sine", 0.11); tone(1174.66, 0.08, 0.2, "sine", 0.11); },
    springrider: function () { tone(420, 0, 0.18, "sine", 0.13, 760); tone(760, 0.14, 0.16, "sine", 0.1, 480); },
    monkeybars: function () { tone(660, 0, 0.08, "triangle", 0.1); tone(740, 0.09, 0.08, "triangle", 0.1); tone(830, 0.18, 0.12, "triangle", 0.1); },
    basketball: function () { tone(180, 0, 0.1, "sine", 0.16, 90); tone(1046.5, 0.28, 0.18, "triangle", 0.12); noiseHit(0.12, 0.05, 2600); },
    hopscotch: function () { [523.25, 587.33, 659.25, 783.99].forEach(function (f, i) { tone(f, i * 0.09, 0.12, "triangle", 0.11); }); },
    trampoline: function () { tone(260, 0, 0.22, "sine", 0.14, 880); },
    animal: function (kind) {
      if (kind === "cat") { tone(720, 0, 0.16, "sine", 0.11, 980); tone(980, 0.13, 0.18, "sine", 0.09, 640); }
      else if (kind === "dog") { noiseHit(0.09, 0.1, 900); tone(240, 0, 0.1, "square", 0.07, 160); noiseHit(0.09, 0.08, 900); }
      else if (kind === "duck") { tone(420, 0, 0.12, "square", 0.07, 260); tone(420, 0.16, 0.12, "square", 0.06, 260); }
      else if (kind === "bird") { tone(1320, 0, 0.08, "sine", 0.09, 1760); tone(1560, 0.1, 0.1, "sine", 0.09, 2093); }
      else if (kind === "rabbit") { tone(880, 0, 0.1, "sine", 0.07); tone(1046.5, 0.09, 0.14, "sine", 0.07); }
      else { tone(980, 0, 0.1, "triangle", 0.1, 1320); tone(1320, 0.11, 0.14, "triangle", 0.09, 880); }
    }
  };

  // ---- State ----
  var player = { x: 22 * TILE + 8, y: 13 * TILE + 8, facing: "up", dist: 0, moving: false };
  var keys = {};
  var joy = { x: 0, y: 0, active: false };
  var zoom = 1;
  var night = false;
  try { night = localStorage.getItem("portfolioQuestNight") === "1"; } catch (e) {}
  // Progress persists in localStorage, so it survives refresh and
  // returning later; the Reset button clears it. Saves left in
  // sessionStorage by the earlier session-only version are migrated
  // across once, then dropped.
  var PROGRESS_KEYS = ["portfolioQuestV6", "portfolioQuestV6Reward", "portfolioQuestChest", "portfolioQuestChestSpot", "portfolioQuestChestLast"];
  try {
    PROGRESS_KEYS.forEach(function (k) {
      var old = sessionStorage.getItem(k);
      if (old !== null && localStorage.getItem(k) === null) localStorage.setItem(k, old);
      sessionStorage.removeItem(k);
    });
  } catch (e) {}
  var visited = {};
  try {
    JSON.parse(localStorage.getItem("portfolioQuestV6") || "[]").forEach(function (id) { if (placeById(id)) visited[id] = true; });
  } catch (e) {}
  // Bonus workshop visit, tracked separately so it can never inflate
  // the 15-place quest count or the share text.
  var bonusVisited = false;
  try { bonusVisited = localStorage.getItem("portfolioQuestBonus") === "1"; } catch (e) {}
  var puzzleSolved = false;
  try { puzzleSolved = localStorage.getItem("portfolioQuestPuzzle") === "1"; } catch (e) {}
  // First-featured-project payoff: shown once per progress, when the
  // first project dialog closes. Progress that already includes a
  // project (from before this payoff existed) counts as shown, so it
  // never fires late as a "first" project that is not one.
  var payoffShown = false;
  try { payoffShown = localStorage.getItem("portfolioQuestFirstProjectPayoff") === "1"; } catch (e) {}
  if (!payoffShown && PLACES.some(function (pl) { return pl.cat === "projects" && visited[pl.id]; })) {
    payoffShown = true;
    try { localStorage.setItem("portfolioQuestFirstProjectPayoff", "1"); } catch (e) {}
  }
  function saveProgress() {
    try { localStorage.setItem("portfolioQuestV6", JSON.stringify(Object.keys(visited))); } catch (e) { /* ignore */ }
  }
  var dialog = null;
  // Screen rect of the canvas-drawn proximity prompt pill, refreshed
  // every frame it is drawn (null when no prompt shows). Tapping the
  // pill must run the prompted action, never tap through to whatever
  // world object happens to sit behind it on screen.
  var promptRect = null;
  var camX = 0, camY = 0;
  var pan = { x: 0, y: 0 }; // free camera offset, set by dragging the map
  var rewardPending = false, rewardShown = false;
  try { rewardShown = localStorage.getItem("portfolioQuestV6Reward") === "1"; } catch (e) {}
  var chestOpened = false;
  try { chestOpened = localStorage.getItem("portfolioQuestChest") === "1"; } catch (e) {}
  var chestSpot = null, chestLast = null;
  try {
    var ss = localStorage.getItem("portfolioQuestChestSpot");
    if (ss) { var parts = ss.split(","); chestSpot = { x: +parts[0], y: +parts[1] }; }
    var sl = localStorage.getItem("portfolioQuestChestLast");
    if (sl) { var pl = sl.split(","); chestLast = { x: +pl[0], y: +pl[1] }; }
  } catch (e) {}
  function saveChestSpot() { try { localStorage.setItem("portfolioQuestChestSpot", chestSpot.x + "," + chestSpot.y); } catch (e) {} }
  // The chest's tile for this completion: the picked spot once the
  // quest is done, never the previous completion's spot.
  function chestTile() {
    if (chestSpot) return chestSpot;
    if (!allFound()) return null;
    var pool = CHEST_SPOTS.filter(function (s) { return !chestLast || s.x !== chestLast.x || s.y !== chestLast.y; });
    if (!pool.length) pool = CHEST_SPOTS.slice();
    chestSpot = pool[Math.floor(Math.random() * pool.length)];
    saveChestSpot();
    return chestSpot;
  }
  var mailboxOpen = false;
  function allFound() { return PLACES.every(function (p) { return visited[p.id]; }); }

  // ---- DOM ----
  var canvas = document.getElementById("gameCanvas");
  // CSS-pixel viewport + device pixel ratio (capped for perf). All
  // screen-space drawing uses VW/VH; the backing store is VW*DPR.
  var VW = window.innerWidth || 800, VH = window.innerHeight || 600, DPR = 1;
  var ctx = canvas.getContext("2d");
  var counterLinesEl = document.getElementById("counterLines");
  var totalVisitedEl = document.getElementById("totalVisited");
  var totalBuildingsEl = document.getElementById("totalBuildings");
  var questPanel = document.getElementById("questPanel");
  var visitedCounterEl = document.getElementById("visitedCounter");
  var placesPanel = document.getElementById("placesPanel");
  var placesListEl = document.getElementById("placesList");
  var placesToggle = document.getElementById("placesToggle");
  var placesOpen = false;
  var placeBtns = {};
  var joystickEl = document.getElementById("joystick");
  var joyKnob = document.getElementById("joyKnob");
  var zoomLabel = document.getElementById("zoomLabel");
  var minimapWrap = document.getElementById("minimapWrap");
  var minimap = document.getElementById("minimap");
  var minimapCtx = minimap.getContext("2d");
  var minimapToggle = document.getElementById("minimapToggle");
  var howtoEl = document.getElementById("howto");
  var loadMsgEl = document.getElementById("loadScreen");
  var howtoOpen = false;
  var dialogBackdropEl = document.getElementById("dialogBackdrop");
  var dialogEl = document.getElementById("gameDialog");
  var dialogTitleEl = document.getElementById("dialogTitle");
  var dialogBodyEl = document.getElementById("dialogBody");
  var dialogHintEl = document.getElementById("dialogHint");
  var dialogActionsEl = document.getElementById("dialogActions");
  var dialogTrophyEl = document.getElementById("dialogTrophy");
  var payoffToastEl = document.getElementById("payoffToast");
  var petToastEl = document.getElementById("petToast");
  var petToastTimer = null;
  var petAnim = null; // { animal, start, until } robot arm-stroke animation
  var srAnnouncerEl = document.getElementById("srAnnouncer");
  var pendingOpener = null; // element focus returns to when a dialog closes
  var pendingPlacesBtn = null; // Places button to reopen the list on close
  function showHowto() { howtoOpen = true; howtoEl.hidden = false; }
  function hideHowto() {
    howtoOpen = false; howtoEl.hidden = true;
    try { localStorage.setItem("portfolioQuestHowTo", "1"); } catch (e) { /* ignore */ }
  }
  document.getElementById("howtoStart").addEventListener("click", hideHowto);
  document.getElementById("howtoBtn").addEventListener("click", showHowto);
  minimapToggle.addEventListener("click", function () {
    var collapsed = minimapWrap.classList.toggle("collapsed");
    minimapToggle.textContent = collapsed ? "+" : "−";
  });
  minimap.addEventListener("click", function (e) {
    // Clicking the mini-map moves the camera there.
    var r = minimap.getBoundingClientRect();
    var wx = (e.clientX - r.left) / r.width * WORLD_W;
    var wy = (e.clientY - r.top) / r.height * WORLD_H;
    pan.x = Math.max(-WORLD_W, Math.min(WORLD_W, wx - player.x));
    pan.y = Math.max(-WORLD_H, Math.min(WORLD_H, wy - player.y));
  });
  totalBuildingsEl.textContent = String(PLACES.length);
  var countSpans = {};
  CATS.forEach(function (cat) {
    var line = document.createElement("div");
    line.className = "counter-line";
    var name = document.createElement("span");
    var ci = document.createElement("span");
    ci.className = "ci";
    ci.appendChild(svgEl(cat.id, "#f6d743"));
    name.appendChild(ci);
    name.appendChild(document.createTextNode(cat.label));
    var count = document.createElement("span");
    count.className = "count";
    countSpans[cat.id] = count;
    line.appendChild(name); line.appendChild(count);
    counterLinesEl.appendChild(line);
  });
  function catTotals() {
    var totals = {};
    CATS.forEach(function (c) { totals[c.id] = { found: 0, total: 0 }; });
    PLACES.forEach(function (p) {
      totals[p.cat].total++;
      if (visited[p.id]) totals[p.cat].found++;
    });
    return totals;
  }
  function renderCounters() {
    var totals = catTotals(), all = 0;
    CATS.forEach(function (c) {
      countSpans[c.id].textContent = totals[c.id].found + "/" + totals[c.id].total;
      all += totals[c.id].found;
    });
    totalVisitedEl.textContent = String(all);
    if (visitedCounterEl) {
      visitedCounterEl.textContent = all + "/" + PLACES.length;
      visitedCounterEl.setAttribute("aria-label", "Visited " + all + " of " + PLACES.length + " places");
    }
    return all;
  }
  function buildingVisited(bid) {
    if (bid === "cityu") return !!visited.ms;
    if (bid === "devshop") return bonusVisited;
    return !!visited[bid];
  }

  // ---- Accessible HTML dialogs (v65) ----
  // Every dialog (place/project, workshop bonus, contact, chest and
  // completion rewards, mailbox letter, animal) is real DOM over the
  // map: heading, text, and real links/buttons, built only with
  // createElement/textContent for Trusted Types/CSP. Focus moves into
  // the dialog on open, Tab cycles inside it, Esc closes, and focus
  // returns to whatever opened it (a Places item's toggle, or canvas).
  function announce(msg) { if (srAnnouncerEl) srAnnouncerEl.textContent = msg; }
  // ---- Short tour (optional guided route) ----
  // Spawn -> Developer Workshop -> Learn to Drive. Only steers the
  // gold arrow/mini-map objective; visiting, progress and the full
  // 15-place hunt are untouched, and it can be exited anytime.
  var tourStep = -1; // -1 = off, 0/1 = current stop
  var tourBtnEl = document.getElementById("tourBtn");
  var hintEl = document.getElementById("hint");
  var defaultHint = hintEl ? hintEl.textContent : "";
  function tourStops() { return [BONUS, placeById("drive")]; }
  function tourTarget() { return tourStep >= 0 ? tourStops()[tourStep] : null; }
  function renderTour() {
    var t = tourTarget();
    if (tourBtnEl) {
      tourBtnEl.textContent = t ? "Exit tour" : "Short tour";
      tourBtnEl.setAttribute("aria-label", t ? "Exit short tour" : "Start short tour");
      tourBtnEl.setAttribute("aria-pressed", t ? "true" : "false");
    }
    if (hintEl) hintEl.textContent = t
      ? "Short tour " + (tourStep + 1) + "/2: follow the gold arrow to " + t.label + " \u00b7 Exit tour anytime"
      : defaultHint;
  }
  function startTour() {
    tourStep = 0;
    hideHowto();
    pan.x = 0; pan.y = 0;
    renderTour();
    announce("Short tour started. Follow the gold arrow to the Developer Workshop.");
    focusEl(canvas);
  }
  function endTour(msg) {
    tourStep = -1;
    renderTour();
    if (msg) announce(msg);
  }
  function tourAdvance(entry) {
    var t = tourTarget();
    if (!t || entry.id !== t.id) return;
    tourStep++;
    if (tourStep >= tourStops().length) {
      endTour("Short tour complete. Keep exploring, or open Places for the full quest.");
      if (hintEl) hintEl.textContent = "Short tour complete \u2014 keep exploring, or visit all 15 places.";
    } else {
      renderTour();
      announce("Tour stop done. Next: " + tourTarget().label + ".");
    }
  }
  if (tourBtnEl) tourBtnEl.addEventListener("click", function () {
    if (tourStep >= 0) { endTour("Short tour exited."); focusEl(canvas); }
    else startTour();
  });
  var howtoTourEl = document.getElementById("howtoTour");
  if (howtoTourEl) howtoTourEl.addEventListener("click", startTour);
  renderTour();

  function focusEl(el) { if (el && typeof el.focus === "function") el.focus(); }
  function clearChildren(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function dialogActionDefs() {
    var b = dialog.b;
    if (dialog.mode === "overview" && b.contact) {
      return [{ label: "Email", href: "mailto:sumitkc74@gmail.com" },
        { label: "LinkedIn", href: b.linkedin }, { label: "GitHub", href: b.github },
        { label: dialog.copyLabel || "Copy email", action: "copyemail" },
        { label: "Close", action: "close" }];
    }
    if (dialog.mode === "puzzle") {
      return [{ label: "Share one nearest-wins order", action: "puzzle-right" },
        { label: "Remove the prompt", action: "puzzle-wrong" },
        { label: "Pet from farther away", action: "puzzle-wrong" },
        { label: "Back", action: "back" }];
    }
    if (dialog.mode === "puzzleDone") {
      return [{ label: "Back", action: "back", gold: true }, { label: "Close", action: "close" }];
    }
    if (dialog.mode === "overview") {
      var defs = [{ label: "See details", action: "details", gold: true }];
      if (b.bonus) defs.push({ label: puzzleSolved ? "Debug puzzle \u2713" : "Try debug puzzle", action: "puzzle", gold: true });
      if (b.demo) defs.push({ label: "Live Demo", href: b.demo, gold: true });
      if (b.source) defs.push({ label: "Source", href: b.source, gold: true });
      if (b.github) defs.push({ label: "GitHub", href: b.github, gold: true });
      defs.push({ label: "Close", action: "close" });
      return defs;
    }
    if (dialog.mode === "details") {
      var ddefs = [{ label: "Back", action: "back" }];
      if (b.demo) ddefs.push({ label: "Live Demo", href: b.demo, gold: true });
      if (b.source) ddefs.push({ label: "Source", href: b.source, gold: true });
      if (b.github) ddefs.push({ label: "GitHub", href: b.github, gold: true });
      if (b.link) ddefs.push({ label: b.linkLabel || "Open link", href: b.link, gold: true });
      ddefs.push({ label: "Close", action: "close" });
      return ddefs;
    }
    if (dialog.mode === "letter") return [{ label: "Close", action: "close" }];
    // Reward dialogs (Portfolio Master and the treasure chest).
    return [{ label: "View r\u00e9sum\u00e9", href: "Sumit_KC_Resume.pdf", gold: true },
      { label: "Get in touch", href: "mailto:sumitkc74@gmail.com", gold: true },
      { label: dialog.shareLabel || "Copy share link", action: "share", gold: true },
      { label: "Close", action: "close" }];
  }
  function renderDialogBody() {
    clearChildren(dialogBodyEl);
    var b = dialog.b;
    var text = dialog.puzzleText || (dialog.mode === "overview" ? (b.overview || b.body) : b.body);
    var list = null;
    String(text || "").split("\n").forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed) { list = null; return; }
      if (trimmed.charAt(0) === "\u2022") {
        if (!list) { list = document.createElement("ul"); dialogBodyEl.appendChild(list); }
        var li = document.createElement("li");
        li.textContent = trimmed.replace(/^\u2022\s*/, "");
        list.appendChild(li);
      } else if (dialog.mode === "details" && trimmed.length <= 40 && !/[.!?]$/.test(trimmed)) {
        list = null;
        var h = document.createElement("h3");
        h.textContent = trimmed;
        dialogBodyEl.appendChild(h);
      } else {
        list = null;
        var para = document.createElement("p");
        para.textContent = trimmed;
        dialogBodyEl.appendChild(para);
      }
    });
  }
  function renderDialog() {
    if (!dialog || !dialogEl) return;
    var b = dialog.b;
    dialogTitleEl.textContent = b.title || "";
    if (dialogTrophyEl) dialogTrophyEl.hidden = !b.trophy;
    renderDialogBody();
    dialogHintEl.textContent = dialog.mode === "puzzle" ? "Optional puzzle \u00b7 Esc to close"
      : dialog.mode === "overview"
      ? (b.contact ? "Use the buttons below \u00b7 Esc to close" : "See details for more \u00b7 Esc to close")
      : dialog.mode === "details" ? "Back for the overview \u00b7 Esc to close"
      : "Esc to close";
    clearChildren(dialogActionsEl);
    dialogActionDefs().forEach(function (def) {
      var el;
      if (def.href) {
        el = document.createElement("a");
        el.setAttribute("href", def.href);
        if (def.href.indexOf("mailto:") !== 0) {
          el.setAttribute("target", "_blank");
          el.setAttribute("rel", "noopener");
        }
        el.addEventListener("click", function () { SFX.demo(); });
      } else {
        el = document.createElement("button");
        el.type = "button";
        el.addEventListener("click", function () { doDialogAction(def.action); });
        if (def.action === "copyemail") dialog.copyBtn = el;
        if (def.action === "share") dialog.shareBtn = el;
      }
      el.className = "dialog-btn" + (def.gold || def.href ? " dialog-btn-gold" : "");
      el.textContent = def.label;
      dialogActionsEl.appendChild(el);
    });
    if (dialogBackdropEl) dialogBackdropEl.hidden = false;
  }
  function showDialog(state) {
    var opener = pendingOpener;
    pendingOpener = null;
    if (!opener) {
      var ae = document.activeElement;
      opener = (ae && ae !== document.body && ae.tagName && /^(BUTTON|A)$/.test(ae.tagName)) ? ae : canvas;
    }
    state.opener = opener;
    state.placesBtn = pendingPlacesBtn;
    pendingPlacesBtn = null;
    dialog = state;
    keys = {};
    renderDialog();
    announce((state.b.title || "Dialog") + " opened");
    focusEl(dialogEl);
    joyEnd();
  }
  function hideDialogDom() { if (dialogBackdropEl) dialogBackdropEl.hidden = true; }
  function showPayoff() {
    if (payoffShown) return;
    payoffShown = true;
    try { localStorage.setItem("portfolioQuestFirstProjectPayoff", "1"); } catch (e) {}
    if (payoffToastEl) { payoffToastEl.hidden = false; armPayoffTimer(); }
    announce("First project found. R\u00e9sum\u00e9 and contact are here anytime.");
    SFX.reward();
    if (!reducedMotion) {
      confetti = [];
      var cols = ["#f6d743", "#ff7aa2", "#4db6e2", "#7ed37e", "#ffffff"];
      for (var ci = 0; ci < 40; ci++) confetti.push({
        x: player.x, y: player.y - 10,
        vx: (Math.random() - 0.5) * 110, vy: -40 - Math.random() * 80,
        life: 1.0 + Math.random() * 0.6, age: 0, color: cols[ci % cols.length],
        size: 1.6 + Math.random() * 1.8 });
    }
  }
  var payoffTimer = null;
  function hidePayoff() {
    if (payoffTimer) { clearTimeout(payoffTimer); payoffTimer = null; }
    if (payoffToastEl) payoffToastEl.hidden = true;
  }
  // The banner dismisses itself after 15s (paused while hovered or
  // focused, so the buttons stay reachable); resume/contact remain
  // available at the Contact building and on the portfolio page.
  function armPayoffTimer() {
    if (payoffTimer) clearTimeout(payoffTimer);
    payoffTimer = setTimeout(hidePayoff, 15000);
  }
  if (dialogBackdropEl) dialogBackdropEl.addEventListener("click", function (e) {
    if (e.target === dialogBackdropEl) closeDialog();
  });
  var payoffDismissEl = document.getElementById("payoffDismiss");
  if (payoffDismissEl) payoffDismissEl.addEventListener("click", function () { hidePayoff(); SFX.click(); focusEl(canvas); });
  if (payoffToastEl) {
    payoffToastEl.addEventListener("mouseenter", function () {
      if (payoffTimer) { clearTimeout(payoffTimer); payoffTimer = null; }
    });
    payoffToastEl.addEventListener("mouseleave", function () {
      if (!payoffToastEl.hidden) armPayoffTimer();
    });
    payoffToastEl.addEventListener("focusin", function () {
      if (payoffTimer) { clearTimeout(payoffTimer); payoffTimer = null; }
    });
    payoffToastEl.addEventListener("focusout", function () {
      if (!payoffToastEl.hidden) armPayoffTimer();
    });
  }
  ["payoffResume", "payoffContact"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", function () { SFX.demo(); });
  });
  function openDialog(entry, firstProject) {
    SFX.open();
    showDialog({ b: dialogFor(entry), mode: "overview", firstProject: !!firstProject });
  }
  function nearestAnimal(maxDist) {
    var best = null, bestDist = 1e9;
    ANIMALS.forEach(function (a) {
      var d = Math.hypot(a.x - player.x, a.y - player.y);
      if (d < bestDist) { bestDist = d; best = a; }
    });
    return bestDist <= maxDist ? { animal: best, dist: bestDist } : null;
  }
  function petAnimal(a) {
    var now = performance.now();
    a.happyUntil = now + 2800;
    ANIMALS.forEach(function (o) { if (o !== a) { o.followUntil = 0; o.returning = true; } });
    a.dir = player.x >= a.x ? 1 : -1;
    // The robot turns to face the animal so its arm reaches toward it.
    var pdx = a.x - player.x, pdy = a.y - player.y;
    if (Math.abs(pdy) > Math.abs(pdx)) player.facing = pdy < 0 ? "up" : "down";
    else player.facing = pdx < 0 ? "left" : "right";
    // Step right in beside the animal first: the petting arm is
    // exactly the normal idle arm length and never stretches, so the
    // robot goes close enough for that arm to reach the animal's
    // back. Spot: 10px to the robot's current side, slightly above
    // the animal's centre so the shoulder lines up with its back.
    // A spot must be walkable and dry (never inside a building or
    // the pond); if both sides are blocked, stay put.
    var sideSign = player.x >= a.x ? 1 : -1;
    var stepTo = null;
    function dryOk(px, py) {
      if (collides(px, py)) return false;
      var txx = Math.floor(px / TILE), tyy = Math.floor(py / TILE);
      return txx >= 0 && tyy >= 0 && txx < COLS && tyy < ROWS && grid[tyy][txx] !== WATER;
    }
    var sides = [sideSign, -sideSign];
    for (var si = 0; si < sides.length && !stepTo; si++) {
      var candX = a.x + sides[si] * 10, candY = a.y - 3;
      if (Math.hypot(player.x - candX, player.y - candY) <= 2) { stepTo = null; sideSign = sides[si]; break; }
      var midX = (player.x + candX) / 2, midY = (player.y + candY) / 2;
      if (dryOk(candX, candY) && dryOk(midX, midY)) { stepTo = { x: candX, y: candY }; sideSign = sides[si]; }
    }
    a.dir = sideSign;
    player.facing = sideSign > 0 ? "left" : "right";
    if (stepTo && reducedMotion) { player.x = stepTo.x; player.y = stepTo.y; stepTo = null; }
    // After petting, the animal follows briefly, then heads home. It
    // holds still while being petted so the step-in lands beside it.
    a.followUntil = now + 20000;
    a.petHoldUntil = now + 1600;
    a.returning = false;
    a.wait = 0;
    petAnim = { animal: a, start: now, until: now + 1600,
      fromX: player.x, fromY: player.y,
      toX: stepTo ? stepTo.x : player.x, toY: stepTo ? stepTo.y : player.y,
      stepDur: stepTo ? 300 : 0 };
    SFX.animal(a.kind);
    if (petToastEl) {
      petToastEl.textContent = a.note;
      petToastEl.hidden = false;
      if (petToastTimer) clearTimeout(petToastTimer);
      petToastTimer = setTimeout(function () { petToastEl.hidden = true; }, 3400);
    }
    announce(a.note);
  }
  function animalTileOk(a, tx, ty) {
    if (tx < 1 || ty < 1 || tx >= COLS - 1 || ty >= ROWS - 1) return false;
    if (Math.hypot(tx - a.home[0], ty - a.home[1]) > a.radius) return false;
    if (buildingAt(tx, ty) || onFile(tx, ty)) return false;
    for (var i = 0; i < LAMPS.length; i++) if (LAMPS[i].x === tx && LAMPS[i].y === ty) return false;
    var t = grid[ty][tx];
    if (a.kind === "duck") return t === WATER;
    if (t !== GRASS && t !== PATH && t !== FLOWER) return false;
    // Keep out of the playgrounds and courtyards; the cat may use the
    // house garden, and the dog/bird may use the paths by their homes.
    for (var j = 0; j < PLOTS.length; j++) {
      var p = PLOTS[j];
      if (tx >= p.x0 && tx <= p.x1 && ty >= p.y0 && ty <= p.y1) {
        return a.kind === "cat" && p.bid === "house";
      }
    }
    return true;
  }
  function updateAnimals(dt) {
    if (reducedMotion) { ANIMALS.forEach(function (a) { a.moving = false; }); return; }
    ANIMALS.forEach(function (a) {
      a.phase += dt;
      var nowMs = performance.now();
      if (a.petHoldUntil && nowMs < a.petHoldUntil) { a.moving = false; return; }
      if (a.followUntil && nowMs > a.followUntil) { a.followUntil = 0; a.returning = true; }
      if (a.followUntil || a.returning) {
        var hx = a.home[0] * TILE + 8, hy = a.home[1] * TILE + 8;
        var gx = a.returning ? hx : player.x, gy = a.returning ? hy : player.y;
        var gdx = gx - a.x, gdy = gy - a.y, gd = Math.hypot(gdx, gdy);
        var stopAt = a.returning ? 3 : 20;
        if (gd <= stopAt) {
          a.moving = false;
          if (a.returning) { a.returning = false; a.tx = a.x; a.ty = a.y; a.wait = 1; }
          return;
        }
        if (!a.returning && gd > 190) { a.followUntil = 0; a.returning = true; a.moving = false; return; }
        var fstep = Math.min(gd - stopAt, Math.max(a.speed * 2.4, 44) * dt);
        var fnx = a.x + gdx / gd * fstep, fny = a.y + gdy / gd * fstep;
        function followTileOk(px, py) {
          var tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
          if (tx < 1 || ty < 1 || tx >= COLS - 1 || ty >= ROWS - 1) return false;
          if (buildingAt(tx, ty)) return false;
          var t = grid[ty][tx];
          if (a.kind === "duck") return t === WATER;
          return t !== WATER && t !== TREE && t !== ROCK;
        }
        if (followTileOk(fnx, fny)) { a.x = fnx; a.y = fny; }
        else if (followTileOk(fnx, a.y)) a.x = fnx;
        else if (followTileOk(a.x, fny)) a.y = fny;
        else { a.moving = false; return; }
        a.moving = true;
        if (Math.abs(gdx) > 1) a.dir = gdx > 0 ? 1 : -1;
        return;
      }
      if (a.wait > 0) { a.wait -= dt; a.moving = false; return; }
      var dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
      if (d < 2) {
        a.moving = false;
        a.wait = 1.2 + Math.random() * 3.2;
        for (var tries = 0; tries < 24; tries++) {
          var tx = Math.round(a.home[0] + (Math.random() * 2 - 1) * a.radius);
          var ty = Math.round(a.home[1] + (Math.random() * 2 - 1) * a.radius);
          if (animalTileOk(a, tx, ty)) { a.tx = tx * TILE + 8; a.ty = ty * TILE + 8; break; }
        }
        return;
      }
      var step = Math.min(d, a.speed * dt);
      var nx = a.x + dx / d * step, ny = a.y + dy / d * step;
      if (!animalTileOk(a, Math.floor(nx / TILE), Math.floor(ny / TILE))) {
        a.tx = a.x; a.ty = a.y; a.wait = 0.8; a.moving = false; return;
      }
      a.x = nx; a.y = ny; a.moving = true;
      if (Math.abs(dx) > 1) a.dir = dx > 0 ? 1 : -1;
    });
  }
  // ---- Soccer ball ----
  function ballDist() { return Math.hypot(BALL.x - player.x, BALL.y - player.y); }
  function kickBall(dx, dy) {
    var now = performance.now();
    if (now - BALL.lastKick < 250) return;
    var len = Math.hypot(dx, dy);
    if (len < 0.01) {
      var f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.facing] || [0, 1];
      dx = f[0]; dy = f[1]; len = 1;
    }
    // A kick in the pond is stronger, so the ball can be retrieved
    // out of the water instead of dying against the drag.
    var speed = BALL.inWater ? 195 : reducedMotion ? 90 : 175;
    BALL.vx = dx / len * speed;
    BALL.vy = dy / len * speed;
    BALL.stuckT = 0;
    BALL.lastKick = now;
    SFX.kick();
    if (BALL.inWater) { BALL.splashAt = now; SFX.splash(); }
  }
  function ballPointBlocked(x, y) {
    if (x < BALL.r || y < BALL.r || x > WORLD_W - BALL.r || y > WORLD_H - BALL.r) return true;
    var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    var t = grid[ty][tx];
    if (t === TREE || t === ROCK) return true; // water: ball splashes in
    if (buildingAt(tx, ty)) return true;
    for (var i = 0; i < LAMPS.length; i++) {
      if (Math.hypot(LAMPS[i].x * TILE + 8 - x, LAMPS[i].y * TILE + 8 - y) < BALL.r + 2) return true;
    }
    // Goal posts and net back bounce the ball; the mouth is open.
    if (Math.hypot(GOAL.x - x, GOAL.y0 - y) < BALL.r + 1.6) return true;
    if (Math.hypot(GOAL.x - x, GOAL.y1 - y) < BALL.r + 1.6) return true;
    if (x > GOAL.x + GOAL.depth - BALL.r && y > GOAL.y0 && y < GOAL.y1) return true;
    for (var j = 0; j < PLAY_ITEMS.length; j++) {
      var it = PLAY_ITEMS[j];
      if (it.type !== "bench") continue;
      if (x > it.bx - 6 - BALL.r && x < it.bx + 6 + BALL.r &&
          y > it.seatTop - 3 - BALL.r && y < it.seatTop + 5 + BALL.r) return true;
    }
    return false;
  }
  function ballBlocked(x, y) {
    var r = BALL.r - 1;
    return ballPointBlocked(x, y) || ballPointBlocked(x - r, y) ||
      ballPointBlocked(x + r, y) || ballPointBlocked(x, y - r) ||
      ballPointBlocked(x, y + r);
  }
  function resetBall() {
    BALL.x = BALL.homeX; BALL.y = BALL.homeY;
    BALL.vx = 0; BALL.vy = 0; BALL.stuckT = 0;
    BALL.inWater = false; BALL.waterT = 0; BALL.splashAt = 0;
  }
  function ballInWater(x, y) {
    var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && grid[ty][tx] === WATER;
  }
  // Nearest shore tile centre, so a floating ball drifts to the edge
  // where it can be kicked back out; it never stays lost mid-pond.
  function nearestShore() {
    var best = null, bestD = 1e18;
    for (var ty = 0; ty < ROWS; ty++) for (var tx = 0; tx < COLS; tx++) {
      if (grid[ty][tx] === WATER || grid[ty][tx] === TREE || grid[ty][tx] === ROCK) continue;
      var cx = tx * TILE + 8, cy = ty * TILE + 8;
      var d = (cx - BALL.x) * (cx - BALL.x) + (cy - BALL.y) * (cy - BALL.y);
      if (d < bestD) { bestD = d; best = { x: cx, y: cy }; }
    }
    return best;
  }
  function updateBall(dt) {
    var inW = ballInWater(BALL.x, BALL.y);
    if (inW !== BALL.inWater) {
      BALL.inWater = inW;
      BALL.splashAt = performance.now();
      SFX.splash();
      if (inW) { BALL.vx *= 0.35; BALL.vy *= 0.35; BALL.waterT = 0; }
    }
    var speed = Math.hypot(BALL.vx, BALL.vy);
    if (inW) {
      BALL.waterT += dt;
      if (BALL.waterT > 30) { resetBall(); return; } // never lost
      if (speed < 30) {
        var shore = nearestShore();
        if (shore) {
          var sdx = shore.x - BALL.x, sdy = shore.y - BALL.y;
          var slen = Math.hypot(sdx, sdy) || 1;
          BALL.vx += sdx / slen * 45 * dt;
          BALL.vy += sdy / slen * 45 * dt;
          speed = Math.hypot(BALL.vx, BALL.vy);
        }
      }
    } else BALL.waterT = 0;
    if (ballBlocked(BALL.x, BALL.y) && speed === 0) { resetBall(); return; }
    if (speed < 6 && !inW) { BALL.vx = 0; BALL.vy = 0; return; }
    var startX = BALL.x, startY = BALL.y;
    var steps = Math.max(1, Math.ceil(speed * dt / 4));
    var sdt = dt / steps;
    for (var i = 0; i < steps; i++) {
      var nx = BALL.x + BALL.vx * sdt;
      // Goal: centre crosses the line between the posts, west to east.
      if (BALL.x < GOAL.x && nx >= GOAL.x && BALL.y > GOAL.y0 + 2 && BALL.y < GOAL.y1 - 2) {
        goalBannerUntil = performance.now() + 2600;
        SFX.goal();
        if (!reducedMotion) {
          confetti = [];
          var cols = ["#f6d743", "#ff7aa2", "#4db6e2", "#7ed37e", "#ffffff"];
          for (var ci = 0; ci < 70; ci++) confetti.push({
            x: GOAL.x, y: (GOAL.y0 + GOAL.y1) / 2,
            vx: (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 90,
            life: 1.1 + Math.random() * 0.7, age: 0, color: cols[ci % cols.length],
            size: 1.6 + Math.random() * 1.8 });
        }
        resetBall();
        return;
      }
      if (ballBlocked(nx, BALL.y)) {
        if (Math.abs(BALL.vx) > 35 && performance.now() - BALL.lastBounce > 120) {
          BALL.lastBounce = performance.now(); SFX.bounce(Math.abs(BALL.vx));
        }
        BALL.vx = -BALL.vx * 0.72;
      } else BALL.x = nx;
      var ny = BALL.y + BALL.vy * sdt;
      if (ballBlocked(BALL.x, ny)) {
        if (Math.abs(BALL.vy) > 35 && performance.now() - BALL.lastBounce > 120) {
          BALL.lastBounce = performance.now(); SFX.bounce(Math.abs(BALL.vy));
        }
        BALL.vy = -BALL.vy * 0.72;
      } else BALL.y = ny;
    }
    BALL.angle += Math.hypot(BALL.vx, BALL.vy) / BALL.r * dt;
    var friction = Math.exp(-(inW ? 3.0 : reducedMotion ? 2.2 : 1.35) * dt);
    BALL.vx *= friction; BALL.vy *= friction;
    if (Math.hypot(BALL.vx, BALL.vy) < 6 && !inW) { BALL.vx = 0; BALL.vy = 0; }
    // Wedged in a corner or somehow out of bounds: send it home.
    if (BALL.x < 0 || BALL.y < 0 || BALL.x > WORLD_W || BALL.y > WORLD_H) { resetBall(); return; }
    if (speed > 20 && Math.hypot(BALL.x - startX, BALL.y - startY) < 0.4) {
      BALL.stuckT += dt;
      if (BALL.stuckT > 1.2) resetBall();
    } else BALL.stuckT = 0;
  }
  function closeDialog() {
    if (!dialog) { hideDialogDom(); return; }
    var closing = dialog;
    dialog = null;
    hideDialogDom();
    keys = {};
    // Visiting everything earns the Portfolio Master reward, shown once
    // the last detail panel closes.
    if (rewardPending && !rewardShown) {
      rewardPending = false; rewardShown = true;
      try { localStorage.setItem("portfolioQuestV6Reward", "1"); } catch (e) {}
      SFX.reward();
      pendingOpener = closing.opener;
      pendingPlacesBtn = closing.placesBtn || null;
      showDialog({ b: { title: "Portfolio Master!", trophy: true,
        body: "You visited all 15 places \u2014 every school, workplace, project file, skill hall, certificate, and home. Your robot's antenna turned gold. See Sumit's resume, or reach out by email." },
        mode: "reward" });
      return;
    }
    SFX.close();
    if (closing.placesBtn) {
      // Opened from Places: reopen the list and focus that place's
      // button so several projects can be browsed in a row.
      setPlacesOpen(true);
      focusEl(closing.placesBtn);
    } else {
      focusEl(closing.opener || canvas);
    }
    if (closing.firstProject) showPayoff();
  }
  // Keyboard-focusable list of all 15 places: real buttons that open
  // the same dialogs as walking up to a place, for visitors who cannot
  // or do not want to navigate the canvas.
  function renderPlaces() {
    QUEST_ORDER.forEach(function (id) {
      var btn = placeBtns[id];
      if (!btn) return;
      var p = placeById(id);
      btn.textContent = (visited[id] ? "\u2713 " : "") + p.label;
      btn.setAttribute("aria-label", p.label + (visited[id] ? ", visited" : ", not visited yet"));
    });
    if (placeBtns.devshop) {
      placeBtns.devshop.textContent = (bonusVisited ? "\u2713 " : "") + BONUS.label + " — Bonus";
      placeBtns.devshop.setAttribute("aria-label", BONUS.label + ", bonus project, not part of the 15-place quest" + (bonusVisited ? ", visited" : ""));
    }
  }
  function setPlacesOpen(open) {
    placesOpen = open;
    if (placesPanel) placesPanel.classList.toggle("hidden", !open);
    if (placesToggle) placesToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) renderPlaces();
  }
  if (placesListEl) {
    QUEST_ORDER.forEach(function (id) {
      var p = placeById(id);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "place-btn";
      btn.addEventListener("click", function () {
        setPlacesOpen(false);
        pendingOpener = btn;
        pendingPlacesBtn = btn;
        enterPlace(p);
      });
      placeBtns[id] = btn;
      placesListEl.appendChild(btn);
    });
    var bonusBtn = document.createElement("button");
    bonusBtn.type = "button";
    bonusBtn.className = "place-btn";
    bonusBtn.addEventListener("click", function () {
      setPlacesOpen(false);
      pendingOpener = bonusBtn;
      pendingPlacesBtn = bonusBtn;
      enterPlace(BONUS);
    });
    placeBtns.devshop = bonusBtn;
    placesListEl.appendChild(bonusBtn);
    renderPlaces();
  }
  if (placesToggle) placesToggle.addEventListener("click", function () { setPlacesOpen(!placesOpen); SFX.click(); });
  function renderQuest() {
    // The quest log is just the visited totals now; the checklist is gone.
    renderCounters();
    renderPlaces();
  }
  renderQuest();
  document.getElementById("resetBtn").addEventListener("click", function () {
    visited = {}; rewardPending = false; rewardShown = false; bonusVisited = false; puzzleSolved = false;
    payoffShown = false; hidePayoff(); tourStep = -1; renderTour();
    try { localStorage.removeItem("portfolioQuestFirstProjectPayoff"); } catch (e) {}
    try { localStorage.removeItem("portfolioQuestBonus"); localStorage.removeItem("portfolioQuestPuzzle"); } catch (e) {}
    if (chestSpot) { try { localStorage.setItem("portfolioQuestChestLast", chestSpot.x + "," + chestSpot.y); } catch (e) {} chestLast = chestSpot; }
    chestSpot = null; chestOpened = false;
    try {
      localStorage.removeItem("portfolioQuestChest"); localStorage.removeItem("portfolioQuestChestSpot");
      localStorage.removeItem("portfolioQuestV6Reward");
      PROGRESS_KEYS.forEach(function (k) { sessionStorage.removeItem(k); });
    } catch (e) {}
    saveProgress(); closeDialog(); renderQuest();
  });
  // The visited totals live inside the quest log now; one panel, not two.
  function toggleQuest() { questPanel.classList.toggle("hidden"); SFX.quest(); }
  document.getElementById("questToggle").addEventListener("click", toggleQuest);
  var nightInit = true;
  function setNight(on) {
    if (!nightInit && on !== night) { if (on) SFX.night(); else SFX.day(); }
    night = on;
    try { localStorage.setItem("portfolioQuestNight", on ? "1" : "0"); } catch (e) { /* ignore */ }
    document.body.classList.toggle("night", on);
    var btn = document.getElementById("nightToggle");
    if (btn) { btn.textContent = on ? "Day" : "Night"; btn.setAttribute("aria-pressed", on ? "true" : "false"); }
  }
  document.getElementById("nightToggle").addEventListener("click", function (e) { setNight(!night); e.currentTarget.blur(); focusEl(canvas); });
  setNight(night); nightInit = false;
  var soundBtn = document.getElementById("soundToggle");
  function renderSoundBtn() {
    if (soundBtn) { soundBtn.textContent = soundOn ? "Mute" : "Sound"; soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false"); }
  }
  if (soundBtn) soundBtn.addEventListener("click", function (e) {
    soundOn = !soundOn;
    try { localStorage.setItem("portfolioQuestSound", soundOn ? "1" : "0"); } catch (e) {}
    renderSoundBtn();
    e.currentTarget.blur(); focusEl(canvas);
  });
  renderSoundBtn();
  // Every HUD button gives a tiny click. The sound button's own toggle
  // runs first, so muting stays silent and unmuting clicks.
  ["howtoBtn", "tourBtn", "howtoTour", "resetBtn", "soundToggle", "centerBtn", "minimapToggle", "howtoStart", "zoomLabel", "backLink"].forEach(function (id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener("click", function () { SFX.click(); });
  });
  if (VW <= 900) questPanel.classList.add("hidden");

  var lastZoomSound = 0;
  function setZoom(z) {
    var old = zoom;
    zoom = Math.max(0.6, Math.min(2.5, z));
    zoomLabel.textContent = Math.round(zoom * 100) + "%";
    var nowMs = performance.now();
    if (zoom !== old && nowMs - lastZoomSound > 140) {
      lastZoomSound = nowMs;
      if (zoom > old) SFX.zoomIn(); else SFX.zoomOut();
    }
  }
  document.getElementById("zoomIn").addEventListener("click", function () { setZoom(zoom * 1.25); });
  document.getElementById("zoomOut").addEventListener("click", function () { setZoom(zoom / 1.25); });
  document.getElementById("centerBtn").addEventListener("click", function () { pan.x = 0; pan.y = 0; });
  zoomLabel.addEventListener("click", function () { setZoom(1); });

  function nearestPlace(maxDist) {
    var best = null, bestDist = 1e9;
    PLACES.concat([BONUS]).forEach(function (p) {
      var d = Math.hypot(p.x * TILE + 8 - player.x, p.y * TILE + 8 - player.y);
      if (d < bestDist) { bestDist = d; best = p; }
    });
    return bestDist <= maxDist ? best : null;
  }
  function enterPlace(entry) {
    if (entry.bonus) {
      bonusVisited = true;
      try { localStorage.setItem("portfolioQuestBonus", "1"); } catch (e) {}
      renderQuest();
      SFX.visit();
      tourAdvance(entry);
      openDialog(entry);
      return;
    }
    var firstProject = entry.cat === "projects" &&
      !PLACES.some(function (pl) { return pl.cat === "projects" && visited[pl.id]; });
    if (entry.bid === "cityu") { visited.ms = true; visited.ta = true; }
    else visited[entry.id] = true;
    saveProgress(); renderQuest();
    SFX.visit();
    if (allFound()) rewardPending = true;
    tourAdvance(entry);
    openDialog(entry, firstProject);
  }
  function enterChest() {
    chestOpened = true;
    try { localStorage.setItem("portfolioQuestChest", "1"); } catch (e) {}
    SFX.chest();
    showDialog({ b: { title: "Hidden Treasure!", trophy: true,
      body: "You found the hidden treasure! You explored every place in Sumit's town \u2014 schools, workplaces, projects, skills, certificates, home, and contact. The real treasure is the whole story. Thanks for playing!" },
      mode: "reward" });
  }
  function mailboxCenter() {
    var post = null;
    for (var i = 0; i < BLDGS.length; i++) if (BLDGS[i].bid === "post") { post = BLDGS[i]; break; }
    var cx = post.x * TILE + 8, base = post.y * TILE + 16;
    return { x: cx + 27, y: base - 4 };
  }
  function toggleMailbox() {
    mailboxOpen = !mailboxOpen;
    if (mailboxOpen) {
      SFX.mail();
      showDialog({ b: { title: "You've got mail!",
        body: "A letter from Sumit: Hello, traveller! Thanks for visiting my little town. Every building and file here is a piece of my story \u2014 school, work, projects, and home. Enjoy exploring, and don't miss the hidden treasure. \u2014 Sumit" },
        mode: "letter" });
    }
  }
  function tryEnter() {
    if (playing) { stopPlaying(); return; }
    var it = nearestPlayItem(40);
    var animalHit = nearestAnimal(40);
    if (it && animalHit) {
      var ia = playAnchor(it);
      if (animalHit.dist < Math.hypot(ia.x - player.x, ia.y - player.y)) { petAnimal(animalHit.animal); return; }
    }
    if (it) { mountPlay(it); return; }
    var p = nearestPlace(48);
    var mc = mailboxCenter();
    var mDist = Math.hypot(mc.x - player.x, mc.y - player.y);
    var pDist = p ? Math.hypot(p.x * TILE + 8 - player.x, p.y * TILE + 8 - player.y) : 1e9;
    var ct = chestTile();
    var cDist = (ct && !chestOpened) ? Math.hypot(ct.x * TILE + 8 - player.x, ct.y * TILE + 8 - player.y) : 1e9;
    // Nearest interaction wins, so a chest near a place never hijacks it.
    var bd = ballDist();
    var playD = it ? Math.hypot(playAnchor(it).x - player.x, playAnchor(it).y - player.y) : 1e9;
    if (bd <= 36 && bd <= playD && (!animalHit || bd <= animalHit.dist) &&
        bd <= pDist && bd <= mDist && bd <= cDist) {
      kickBall(BALL.x - player.x, BALL.y - player.y);
      return;
    }
    if (animalHit && animalHit.dist < pDist && animalHit.dist < cDist) { petAnimal(animalHit.animal); return; }
    if (mDist <= 36 && mDist < pDist && mDist < cDist) { toggleMailbox(); return; }
    if (p && pDist <= cDist) { enterPlace(p); return; }
    if (cDist <= 48) { enterChest(); return; }
  }

  // ---- Input: keyboard ----
  var KEYMAP = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  document.addEventListener("keydown", function (e) {
    unlockAudio();
    if (howtoOpen) {
      if (e.code === "Space" || e.code === "Enter" || e.code === "Escape" || e.code === "KeyH") { e.preventDefault(); hideHowto(); }
      return;
    }
    if (placesOpen) {
      if (e.code === "Escape") { e.preventDefault(); setPlacesOpen(false); if (placesToggle) placesToggle.focus(); }
      else if (e.code !== "Tab" && !(e.target && e.target.closest && e.target.closest("button, a"))) e.preventDefault();
      return;
    }
    if (dialog) {
      // Movement keys never leak to the game while a dialog is open;
      // Space/Enter activate the focused link/button natively.
      if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = false; e.preventDefault(); return; }
      if (e.code === "Escape") { e.preventDefault(); closeDialog(); }
      else if (e.code === "Tab") {
        e.preventDefault();
        var focusables = dialogActionsEl ? Array.prototype.slice.call(dialogActionsEl.children) : [];
        if (!focusables.length) { focusEl(dialogEl); return; }
        var idx = focusables.indexOf(document.activeElement);
        var next = e.shiftKey
          ? (idx <= 0 ? focusables[focusables.length - 1] : focusables[idx - 1])
          : (idx === -1 || idx === focusables.length - 1 ? focusables[0] : focusables[idx + 1]);
        focusEl(next);
      }
      else if ((e.code === "Space" || e.code === "Enter") &&
               !(e.target && e.target.closest && e.target.closest("button, a"))) {
        e.preventDefault(); dialogAdvance();
      }
      else if (e.code === "KeyB" && dialog.mode === "details") doDialogAction("back");
      else if (e.code === "KeyL" && (dialog.b.demo || dialog.b.source || dialog.b.github || dialog.b.link)) {
        SFX.demo(); window.open(dialog.b.demo || dialog.b.source || dialog.b.github || dialog.b.link, "_blank");
      }
      return;
    }
    // Let Space/Enter activate a focused HUD button or link natively
    // instead of treating them as "enter nearest place".
    if ((e.code === "Space" || e.code === "Enter") && e.target && e.target.closest && e.target.closest("button, a")) return;
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    else if (e.code === "Escape" && playing) { e.preventDefault(); stopPlaying(); }
    else if (e.code === "Space" || e.code === "KeyE") { e.preventDefault(); tryEnter(); }
    else if (e.code === "KeyQ") { toggleQuest(); }
    else if (e.code === "KeyH") { showHowto(); }
    else if (e.code === "KeyC") { pan.x = 0; pan.y = 0; }
    else if (e.code === "KeyN") { setNight(!night); }
    else if (e.key === "+" || e.key === "=") { setZoom(zoom * 1.25); }
    else if (e.key === "-") { setZoom(zoom / 1.25); }
    else if (e.key === "0") { setZoom(1); }
  });
  document.addEventListener("keyup", function (e) { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  function dialogAdvance() {
    if (!dialog) return;
    if (dialog.mode === "overview" && !dialog.b.contact) doDialogAction("details");
    else closeDialog();
  }
  function visitedCount() { return Object.keys(visited).length; }
  function copyShareLink() {
    var text = "I visited " + visitedCount() + "/15 places in Sumit K C's Portfolio Quest: " + window.location.href;
    function done() { if (dialog) { dialog.shareLabel = "Link copied!"; if (dialog.shareBtn) dialog.shareBtn.textContent = "Link copied!"; } SFX.share(); }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { if (dialog) { dialog.shareLabel = "Copy failed"; if (dialog.shareBtn) dialog.shareBtn.textContent = "Copy failed"; } });
        return;
      }
    } catch (e) {}
    if (dialog) { dialog.shareLabel = "Copy unavailable"; if (dialog.shareBtn) dialog.shareBtn.textContent = "Copy unavailable"; }
  }
  function copyEmail() {
    function done() { if (dialog) { dialog.copyLabel = "Email copied!"; if (dialog.copyBtn) dialog.copyBtn.textContent = "Email copied!"; } SFX.share(); }
    function failed() { if (dialog) { dialog.copyLabel = "Copy failed"; if (dialog.copyBtn) dialog.copyBtn.textContent = "Copy failed"; } }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText("sumitkc74@gmail.com").then(done, function () { fallbackCopyEmail(done, failed); });
        return;
      }
    } catch (e) {}
    fallbackCopyEmail(done, failed);
  }
  function fallbackCopyEmail(done, failed) {
    try {
      var ta = document.createElement("textarea");
      ta.value = "sumitkc74@gmail.com";
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand && document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) done(); else failed();
    } catch (e) { failed(); }
  }
  function doDialogAction(act) {
    if (!dialog) return;
    if (act === "details") { dialog.mode = "details"; SFX.page(); renderDialog(); focusEl(dialogEl); announce(dialog.b.title + " details"); }
    else if (act === "back") { dialog.mode = "overview"; dialog.puzzleText = null; SFX.page(); renderDialog(); focusEl(dialogEl); }
    else if (act === "puzzle") { dialog.mode = "puzzle"; dialog.puzzleText = "Debug puzzle (optional)\nBug report: the prompt says \u201cPress Space to pet\u201d, but pressing Space opens a nearby building instead. What is the fix?"; SFX.page(); renderDialog(); focusEl(dialogEl); announce("Debug puzzle opened"); }
    else if (act === "puzzle-wrong") { dialog.puzzleText = "Debug puzzle (optional)\nNot quite \u2014 that hides the symptom or changes the range, but the prompt and Space can still disagree. Try again: what makes them always agree?"; SFX.click(); renderDialog(); focusEl(dialogEl); announce("Not quite, try again"); }
    else if (act === "puzzle-right") { dialog.mode = "puzzleDone"; puzzleSolved = true; try { localStorage.setItem("portfolioQuestPuzzle", "1"); } catch (e) {} dialog.puzzleText = "Solved \u2713\nThe prompt and the Space/tap handler share the same nearest-wins decision order (ride, ball, pet, mailbox, place, chest), so the prompt never promises a different action than the one that happens. That is the technical decision behind this Workshop \u2014 and the quest still stays 15 places."; SFX.reward(); renderDialog(); focusEl(dialogEl); announce("Puzzle solved"); }
    else if (act === "demo") { if (dialog.b.demo) { SFX.demo(); window.open(dialog.b.demo, "_blank"); } }
    else if (act === "github") { if (dialog.b.github) { SFX.demo(); window.open(dialog.b.github, "_blank"); } }
    else if (act === "link") { if (dialog.b.link) { SFX.demo(); window.open(dialog.b.link, "_blank"); } }
    else if (act === "resume") { SFX.click(); window.open("Sumit_KC_Resume.pdf", "_blank"); }
    else if (act === "email") { SFX.click(); window.location.href = "mailto:sumitkc74@gmail.com"; }
    else if (act === "linkedin") { if (dialog.b.linkedin) { SFX.demo(); window.open(dialog.b.linkedin, "_blank"); } }
    else if (act === "copyemail") { copyEmail(); }
    else if (act === "source") { if (dialog.b.source) { SFX.demo(); window.open(dialog.b.source, "_blank"); } }
    else if (act === "share") { copyShareLink(); }
    else if (act === "close") closeDialog();
  }

  // ---- Input: joystick (touch, bottom-left corner only) + taps + pinch ----
  var joyPointer = null, joyCenter = { x: 0, y: 0 }, joyStart = null;
  var panPointer = null, panLast = null, panning = false, panStart = null, panMoved = 0; // drag-to-look camera
  function joyShow(x, y) {
    // Bottom-left corner only: the base stays inside a 200px corner zone,
    // so it never blocks the middle of the screen.
    var cx = Math.max(62, Math.min(Math.min(240, VW * 0.48), x));
    var cy = Math.max(VH - Math.min(240, VH * 0.45), Math.min(VH - 62, y));
    joyCenter = { x: cx, y: cy };
    joystickEl.style.left = (cx - 54) + "px";
    joystickEl.style.top = (cy - 54) + "px";
    joystickEl.style.display = "block";
  }
  function joyUpdate(clientX, clientY) {
    var dx = clientX - joyCenter.x, dy = clientY - joyCenter.y;
    var mag = Math.hypot(dx, dy), max = 42;
    if (mag > max) { dx = dx / mag * max; dy = dy / mag * max; mag = max; }
    joyKnob.style.transform = "translate(" + dx + "px," + dy + "px)";
    var vx = dx / max, vy = dy / max;
    if (Math.hypot(vx, vy) < 0.22) { joy.x = 0; joy.y = 0; }
    else { joy.x = vx; joy.y = vy; }
    joy.active = true;
  }
  function joyEnd() {
    joyPointer = null; joyStart = null; joy.x = 0; joy.y = 0; joy.active = false;
    joyKnob.style.transform = "translate(0px,0px)";
    joystickEl.style.display = "none";
  }
  var tapPointers = {};
  var pinch = null;
  var pinched = false; // a pinch-zoom happened: releases must not count as taps
  canvas.addEventListener("pointerdown", function (e) {
    if (e.preventDefault) e.preventDefault();
    // Clicking the game screen takes keyboard focus back from any HUD
    // button, so Space plays the game instead of re-pressing it.
    focusEl(canvas);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    tapPointers[e.pointerId] = { x: e.clientX, y: e.clientY, t: performance.now() };
    var ids = Object.keys(tapPointers);
    if (ids.length === 2) {
      if (joyPointer !== null) joyEnd();
      panPointer = null; panning = false;
      pinched = true;
      var a = tapPointers[ids[0]], b2 = tapPointers[ids[1]];
      pinch = { dist: Math.hypot(a.x - b2.x, a.y - b2.y), zoom: zoom };
      return;
    }
    if (!dialog && e.pointerType !== "mouse" && e.clientX < Math.min(240, VW * 0.48) && e.clientY > VH - Math.min(240, VH * 0.45)) {
      joyPointer = e.pointerId;
      joyStart = { x: e.clientX, y: e.clientY };
      joyShow(e.clientX, e.clientY);
      joyUpdate(e.clientX, e.clientY);
    } else if (!dialog) {
      // Mouse anywhere, or touch outside the joystick corner: drag to
      // look around, tap to open. A drag becomes a camera pan, never a tap.
      panPointer = e.pointerId;
      panLast = { x: e.clientX, y: e.clientY };
      panStart = { x: e.clientX, y: e.clientY };
      panMoved = 0;
      panning = false;
    }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!tapPointers[e.pointerId]) return;
    tapPointers[e.pointerId] = { x: e.clientX, y: e.clientY, t: tapPointers[e.pointerId].t };
    if (e.pointerId === joyPointer) { joyUpdate(e.clientX, e.clientY); return; }
    if (e.pointerId === panPointer && panLast) {
      var dx = e.clientX - panLast.x, dy = e.clientY - panLast.y;
      if (panStart) panMoved = Math.max(panMoved, Math.hypot(e.clientX - panStart.x, e.clientY - panStart.y));
      if (!panning && Math.hypot(dx, dy) > 10) panning = true;
      if (panning) {
        pan.x -= dx / (zoom * SCALE);
        pan.y -= dy / (zoom * SCALE);
        pan.x = Math.max(-WORLD_W, Math.min(WORLD_W, pan.x));
        pan.y = Math.max(-WORLD_H, Math.min(WORLD_H, pan.y));
      }
      panLast = { x: e.clientX, y: e.clientY };
      return;
    }
    var ids = Object.keys(tapPointers);
    if (pinch && ids.length === 2) {
      var a = tapPointers[ids[0]], b2 = tapPointers[ids[1]];
      var dist = Math.hypot(a.x - b2.x, a.y - b2.y);
      if (pinch.dist > 0) setZoom(pinch.zoom * dist / pinch.dist);
    }
  });
  function endPointer(e) {
    var start = tapPointers[e.pointerId];
    delete tapPointers[e.pointerId];
    if (Object.keys(tapPointers).length < 2) pinch = null;
    var wasJoy = e.pointerId === joyPointer;
    if (wasJoy) {
      var moved = start ? Math.hypot(e.clientX - start.x, e.clientY - start.y) : 999;
      joyEnd();
      if (start && moved <= 14 && performance.now() - start.t <= 800) handleTap(e.clientX, e.clientY);
      return;
    }
    var wasPanPointer = e.pointerId === panPointer;
    var wasPan = wasPanPointer && (panning || panMoved > 8);
    if (wasPanPointer) { panPointer = null; panning = false; }
    if (wasPan) return;
    // A release after scrolling or pinch-zooming is not a tap, so it
    // never opens (or visits) a building.
    if (pinched) { if (Object.keys(tapPointers).length === 0) pinched = false; return; }
    if (!start) return;
    var moved2 = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (moved2 <= 14 && performance.now() - start.t <= 800) handleTap(e.clientX, e.clientY);
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", function (e) {
    delete tapPointers[e.pointerId];
    if (Object.keys(tapPointers).length < 2) pinch = null;
    if (Object.keys(tapPointers).length === 0) pinched = false;
    if (e.pointerId === joyPointer) joyEnd();
    if (e.pointerId === panPointer) { panPointer = null; panning = false; }
  });
  canvas.addEventListener("wheel", function (e) {
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.1 : 0.9));
  }, { passive: false });
  // Tap box half-extents per play item, sized to the sprite: a bench
  // is a small target, the wide rides a bigger one. The old uniform
  // 60x60 world-px box (anchor +-20 plus touch padding) made items
  // overlap each other and the scenery behind the prompt pill, and
  // the first box in list order won regardless of where the tap fell.
  function playTapHalf(it) {
    switch (it.type) {
      case "bench": return [11, 8];
      case "swing": return [11, 13];
      case "seesaw": return [17, 11];
      case "slide": return [15, 15];
      case "monkeybars": return [19, 15];
      case "trampoline": case "roundabout": return [17, 13];
      case "springrider": return [13, 13];
      default: return [15, 13]; // basketball, hopscotch
    }
  }
  function handleTap(sx, sy) {
    unlockAudio();
    if (howtoOpen) return;
    if (dialog) return; // HTML dialog above the canvas handles its own taps
    // The prompt pill is drawn on the canvas, so a tap on it would
    // otherwise map to the world behind it (tapping "Tap to play" by
    // the Classic playground landed on the house-garden bench's tap
    // box and sat the player down there). Run the prompted action —
    // the same nearest-wins decision Space makes — instead.
    if (promptRect && sx >= promptRect[0] && sx <= promptRect[2] &&
        sy >= promptRect[1] && sy <= promptRect[3]) { tryEnter(); return; }
    var wx = camX + sx / (zoom * SCALE), wy = camY + sy / (zoom * SCALE);
    if (playing) { stopPlaying(); return; }
    var tapPad = coarsePointer ? 6 : 0;
    if (Math.hypot(wx - BALL.x, wy - BALL.y) <= 13 + tapPad) {
      kickBall(BALL.x - player.x, BALL.y - player.y);
      return;
    }
    // Animals: nearest sprite centre wins where boxes overlap.
    var bestAnimal = null, bestAnimalD = 1e9;
    for (var ai = 0; ai < ANIMALS.length; ai++) {
      var an = ANIMALS[ai];
      if (wx >= an.x - 11 - tapPad && wx <= an.x + 11 + tapPad &&
          wy >= an.y - 13 - tapPad && wy <= an.y + 8 + tapPad) {
        var ad = Math.hypot(wx - an.x, wy - (an.y - 3));
        if (ad < bestAnimalD) { bestAnimalD = ad; bestAnimal = an; }
      }
    }
    if (bestAnimal) { petAnimal(bestAnimal); return; }
    // Play items: the item whose anchor is nearest the tap point
    // wins, and only mounts when the player is within prompt range
    // (40, as in tryEnter) — tapping a far ride does nothing instead
    // of teleporting onto it. The tap is consumed either way, so it
    // cannot fall through to a building behind the ride.
    var playPad = coarsePointer ? 4 : 0;
    var bestPlay = null, bestPlayD = 1e9;
    for (var i = 0; i < PLAY_ITEMS.length; i++) {
      var it = PLAY_ITEMS[i];
      var a = playAnchor(it), half = playTapHalf(it);
      if (wx >= a.x - half[0] - playPad && wx <= a.x + half[0] + playPad &&
          wy >= a.y - half[1] - playPad && wy <= a.y + half[1] + playPad) {
        var pd = Math.hypot(wx - a.x, wy - a.y);
        if (pd < bestPlayD) { bestPlayD = pd; bestPlay = it; }
      }
    }
    if (bestPlay) {
      var ba = playAnchor(bestPlay);
      if (Math.hypot(ba.x - player.x, ba.y - player.y) <= 40) mountPlay(bestPlay);
      return;
    }
    var mc = mailboxCenter();
    if (wx >= mc.x - 11 - tapPad && wx <= mc.x + 13 + tapPad && wy >= mc.y - 12 - tapPad && wy <= mc.y + 12 + tapPad) { toggleMailbox(); return; }
    // Buildings: nearest centre wins where sprite boxes overlap
    // (the small workshop's box touches Aankhijhyal's).
    var bestBldg = null, bestBldgD = 1e9;
    for (var bi = 0; bi < BLDGS.length; bi++) {
      var b = BLDGS[bi], cx = b.x * TILE + 8, cy = b.y * TILE + 8, H = bldgH(b);
      var tapL = b.w ? 28 : 52, tapR = b.w ? 28 : 44;
      if (wx >= cx - tapL && wx <= cx + tapR && wy >= cy + 8 - H - 10 && wy <= cy + 12) {
        var bd2 = Math.hypot(wx - cx, wy - cy);
        if (bd2 < bestBldgD) { bestBldgD = bd2; bestBldg = b; }
      }
    }
    if (bestBldg) {
      var entry = bestBldg.bid === "devshop" ? BONUS : null;
      for (var j = 0; !entry && j < PLACES.length; j++) if (PLACES[j].bid === bestBldg.bid) { entry = PLACES[j]; break; }
      if (entry) enterPlace(entry);
      return;
    }
    // Project files: nearest centre wins where boxes overlap.
    var bestFile = null, bestFileD = 1e9;
    for (var k = 0; k < PLACES.length; k++) {
      var p = PLACES[k];
      if (p.kind !== "file") continue;
      var fx = p.x * TILE + 8, fy = p.y * TILE + 8;
      if (wx >= fx - 14 - tapPad && wx <= fx + 14 + tapPad &&
          wy >= fy - 14 - tapPad && wy <= fy + 12 + tapPad) {
        var fd = Math.hypot(wx - fx, wy - fy);
        if (fd < bestFileD) { bestFileD = fd; bestFile = p; }
      }
    }
    if (bestFile) { enterPlace(bestFile); return; }
    var ct = chestTile();
    if (ct && !chestOpened) {
      var ccx = ct.x * TILE + 8, ccy = ct.y * TILE + 8;
      if (wx >= ccx - 14 - tapPad && wx <= ccx + 14 + tapPad &&
          wy >= ccy - 14 - tapPad && wy <= ccy + 12 + tapPad) { enterChest(); return; }
    }
  }

  // ---- Drawing helpers (low-res pixel coords; the frame scales by SCALE*zoom) ----
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  }
  function wrapLines(text, font, maxWidth, maxLines) {
    ctx.font = font;
    var lines = [];
    String(text).split(/\n\s*\n/).forEach(function (para, pi, paras) {
      // A single newline is a hard break, so each bullet point starts on
      // its own line; a blank line still separates paragraphs.
      para.split(/\n/).forEach(function (seg) {
        var words = seg.split(/\s+/).filter(function (w) { return w.length > 0; });
        var line = "";
        words.forEach(function (word) {
          var test = line ? line + " " + word : word;
          if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
          else line = test;
        });
        if (line) lines.push(line);
      });
      if (pi < paras.length - 1) lines.push("");
    });
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/\.?$/, "…");
    }
    return lines;
  }
  function drawCatIcon(cat, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#f2ead8";
    ctx.strokeStyle = "#f2ead8";
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (cat === "school") {
      ctx.beginPath();
      ctx.moveTo(-s, -1); ctx.lineTo(0, -s * 0.6); ctx.lineTo(s, -1); ctx.lineTo(0, s * 0.6); ctx.closePath(); ctx.fill();
      ctx.fillRect(-s * 0.55, s * 0.1, s * 1.1, s * 0.5);
      ctx.beginPath(); ctx.moveTo(s, -1); ctx.lineTo(s, s * 0.8); ctx.stroke();
    } else if (cat === "work") {
      ctx.fillRect(-s * 0.85, -s * 0.4, s * 1.7, s * 1.05);
      ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.4); ctx.lineTo(-s * 0.4, -s * 0.75); ctx.lineTo(s * 0.4, -s * 0.75); ctx.lineTo(s * 0.4, -s * 0.4); ctx.stroke();
    } else if (cat === "projects") {
      ctx.fillRect(-s * 0.25, -s, s * 0.5, s * 0.5);
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, -s * 0.5); ctx.lineTo(-s * 0.8, s * 0.8);
      ctx.quadraticCurveTo(0, s * 1.05, s * 0.8, s * 0.8); ctx.lineTo(s * 0.25, -s * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#16202f";
      ctx.beginPath(); ctx.arc(-s * 0.15, s * 0.45, s * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.3, s * 0.6, s * 0.11, 0, Math.PI * 2); ctx.fill();
    } else if (cat === "skills") {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
      for (var a = 0; a < 8; a++) {
        ctx.save(); ctx.rotate(a * Math.PI / 4);
        ctx.fillRect(-s * 0.14, -s, s * 0.28, s * 0.45);
        ctx.restore();
      }
    } else if (cat === "certs") {
      ctx.beginPath(); ctx.moveTo(-s * 0.5, -s); ctx.lineTo(0, s * 0.1); ctx.lineTo(s * 0.5, -s); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, s * 0.35, s * 0.5, 0, Math.PI * 2); ctx.fill();
    } else if (cat === "contact") {
      ctx.strokeRect(-s, -s * 0.6, s * 2, s * 1.2);
      ctx.beginPath(); ctx.moveTo(-s, -s * 0.6); ctx.lineTo(0, s * 0.2); ctx.lineTo(s, -s * 0.6); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-s, -s * 0.2); ctx.lineTo(0, -s); ctx.lineTo(s, -s * 0.2); ctx.closePath(); ctx.fill();
      ctx.fillRect(-s * 0.7, -s * 0.2, s * 1.4, s * 0.9);
    }
    ctx.restore();
  }
  function drawLabelPillScreen(cx, top, label, cat, visitedFlag, fontPx) {
    ctx.font = "bold " + fontPx + "px system-ui, sans-serif";
    var tw = ctx.measureText(label).width;
    var pw = 30 + tw + 10, ph = 24;
    var px = cx - pw / 2;
    // LED names: the pill stays dark and the letters themselves glow,
    // like lit sign letters, at night.
    ctx.fillStyle = "rgba(22,32,47,0.94)";
    rr(px, top, pw, ph, 2); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 2; ctx.stroke();
    drawCatIcon(cat, px + 15, top + ph / 2, 7);
    ctx.fillStyle = night ? "#fffbe8" : "#ffffff"; ctx.textAlign = "left";
    if (night) { ctx.save(); ctx.shadowColor = "rgba(255, 217, 122, 0.95)"; ctx.shadowBlur = 12; }
    ctx.fillText(label, px + 28, top + ph / 2 + 5);
    if (night) ctx.restore();
    if (visitedFlag) {
      var bx = px + pw + 12, by = top + ph / 2;
      ctx.fillStyle = "#f6d743";
      ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#16202f"; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx - 5, by); ctx.lineTo(bx - 1.5, by + 4); ctx.lineTo(bx + 5, by - 4);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(cx, top - 14, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#c0392b"; ctx.font = "bold 14px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("!", cx, top - 14 + 5);
      ctx.textAlign = "left";
    }
  }
  function grassBase(sx, sy, tx, ty) {
    ctx.fillStyle = "#67b35c"; ctx.fillRect(sx, sy, TILE, TILE);
    var hash = (tx * 31 + ty * 17) % 6;
    ctx.fillStyle = "#4e9a48";
    ctx.fillRect(sx + 3, sy + 4, 1, 1);
    ctx.fillRect(sx + 11, sy + 9, 1, 1);
    if (hash % 2 === 0) ctx.fillRect(sx + 7, sy + 13, 1, 1);
    ctx.fillStyle = "#7cc46e";
    ctx.fillRect(sx + 13, sy + 3, 1, 1);
    if (hash % 3 === 0) ctx.fillRect(sx + 5, sy + 11, 1, 1);
    if (hash === 1) {
      ctx.fillStyle = "#4e9a48";
      ctx.fillRect(sx + 5, sy + 6, 1, 3);
      ctx.fillRect(sx + 8, sy + 5, 1, 4);
      ctx.fillRect(sx + 11, sy + 6, 1, 3);
    }
  }
  function drawTile(t, tx, ty) {
    var sx = tx * TILE, sy = ty * TILE;
    if (t === WATER) {
      ctx.fillStyle = "#4a90d9"; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = "#7ab8e8";
      ctx.fillRect(sx + 3, sy + 7, 6, 1);
      ctx.fillRect(sx + 9, sy + 11, 4, 1);
      ctx.fillStyle = "#2f6fb0";
      if (ty > 0 && grid[ty - 1][tx] !== WATER) ctx.fillRect(sx, sy, TILE, 1);
      if (ty < ROWS - 1 && grid[ty + 1][tx] !== WATER) ctx.fillRect(sx, sy + TILE - 1, TILE, 1);
      if (tx > 0 && grid[ty][tx - 1] !== WATER) ctx.fillRect(sx, sy, 1, TILE);
      if (tx < COLS - 1 && grid[ty][tx + 1] !== WATER) ctx.fillRect(sx + TILE - 1, sy, 1, TILE);
      return;
    }
    grassBase(sx, sy, tx, ty);
    if (t === PATH) {
      ctx.fillStyle = "#e8cf8a"; ctx.fillRect(sx, sy, TILE, TILE);
      ctx.fillStyle = "#d9ba6e";
      ctx.fillRect(sx + 3, sy + 5, 1, 1);
      ctx.fillRect(sx + 10, sy + 11, 1, 1);
      ctx.fillRect(sx + 13, sy + 3, 1, 1);
      if ((tx + ty) % 3 === 0) ctx.fillRect(sx + 6, sy + 9, 1, 1);
    } else if (t === FLOWER) {
      ctx.fillStyle = "#e86a92";
      ctx.fillRect(sx + 4, sy + 4, 1, 1); ctx.fillRect(sx + 6, sy + 4, 1, 1);
      ctx.fillRect(sx + 5, sy + 3, 1, 1); ctx.fillRect(sx + 5, sy + 5, 1, 1);
      ctx.fillStyle = "#f6d743"; ctx.fillRect(sx + 5, sy + 4, 1, 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx + 11, sy + 10, 1, 1); ctx.fillRect(sx + 12, sy + 11, 1, 1);
      ctx.fillStyle = "#e86a92"; ctx.fillRect(sx + 11, sy + 11, 1, 1);
    }
  }
  function drawTree(gx, gy) {
    var cx = gx * TILE + 8, cy = gy * TILE + 8;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 8, cy + 6, 16, 2);
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx - 1, cy + 2, 2, 6);
    ctx.fillStyle = "#2e7a2e";
    ctx.fillRect(cx - 7, cy - 13, 14, 3);
    ctx.fillRect(cx - 9, cy - 10, 18, 4);
    ctx.fillRect(cx - 8, cy - 6, 16, 3);
    ctx.fillStyle = "#256b26";
    ctx.fillRect(cx - 8, cy - 3, 16, 1);
    ctx.fillStyle = "#4ea84e";
    ctx.fillRect(cx - 6, cy - 12, 4, 2);
    ctx.fillRect(cx + 2, cy - 9, 3, 1);
  }
  function drawRock(gx, gy) {
    var cx = gx * TILE + 8, cy = gy * TILE + 8;
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.fillRect(cx - 5, cy + 6, 10, 1);
    ctx.fillStyle = "#8d8d94";
    ctx.fillRect(cx - 5, cy + 2, 10, 4);
    ctx.fillStyle = "#a9a9b0";
    ctx.fillRect(cx - 3, cy + 2, 4, 2);
  }
  function drawBench(px, py) {
    ctx.fillStyle = "#6b4a2f";
    ctx.fillRect(px, py, 12, 2);
    ctx.fillRect(px + 1, py + 2, 2, 3);
    ctx.fillRect(px + 9, py + 2, 2, 3);
    ctx.fillStyle = "#8a5a3a";
    ctx.fillRect(px, py - 3, 12, 2);
  }
  function drawGoal() {
    var x = GOAL.x, y0 = GOAL.y0, y1 = GOAL.y1, d = GOAL.depth;
    // Net: faint box behind the mouth.
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.fillRect(x, y0, d, y1 - y0);
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 0.6;
    for (var ny = y0 + 4; ny < y1; ny += 4) { ctx.beginPath(); ctx.moveTo(x, ny); ctx.lineTo(x + d, ny); ctx.stroke(); }
    for (var nx2 = x + 3; nx2 < x + d; nx2 += 3) { ctx.beginPath(); ctx.moveTo(nx2, y0); ctx.lineTo(nx2, y1); ctx.stroke(); }
    // Frame and posts.
    ctx.strokeStyle = "#f4f6f8"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + d, y0); ctx.lineTo(x + d, y1); ctx.lineTo(x, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(x, y0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y1, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(x, y0, 2.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y1, 2.2, 0, Math.PI * 2); ctx.stroke();
  }
  function drawGoalBanner(now) {
    // Confetti in world space, updated by age from the goal mouth.
    if (confetti.length) {
      var k = zoom * SCALE;
      confetti = confetti.filter(function (c) { return c.age < c.life; });
      confetti.forEach(function (c) {
        var sx = (c.x - camX) * k, sy = (c.y - camY) * k;
        ctx.globalAlpha = Math.max(0, 1 - c.age / c.life);
        ctx.fillStyle = c.color;
        ctx.fillRect(sx, sy, c.size * k / 2, c.size * k / 2);
      });
      ctx.globalAlpha = 1;
    }
    if (now > goalBannerUntil) return;
    ctx.font = "bold 30px system-ui, sans-serif";
    var tw = ctx.measureText("Goal!").width;
    var pw = tw + 44, ph = 48, px = VW / 2 - pw / 2, py = Math.max(76, VH * 0.16);
    ctx.fillStyle = "rgba(22,32,47,0.94)";
    rr(px, py, pw, ph, 16); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#f6d743"; ctx.textAlign = "center";
    ctx.fillText("Goal!", VW / 2, py + 34);
    ctx.textAlign = "left";
  }
  function drawBall() {
    var cx = BALL.x, cy = BALL.y, r = BALL.r;
    if (BALL.inWater) {
      if (!reducedMotion) cy += Math.sin(performance.now() / 400) * 0.8;
      var age = (performance.now() - BALL.splashAt) / 1000;
      ctx.lineWidth = 1;
      for (var ri = 0; ri < 2; ri++) {
        var rr = r + 2 + ri * 3 + (age < 0.9 && !reducedMotion ? age * 12 : 0);
        var alpha = age < 0.9 ? 0.55 * (1 - age / 0.9) : 0.30;
        ctx.strokeStyle = "rgba(255,255,255," + alpha.toFixed(3) + ")";
        ctx.beginPath(); ctx.ellipse(cx, BALL.y + r - 0.5, rr, rr * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(cx, cy + r - 0.5, r, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = "#22262e";
    // Centre pentagon patch, rotating as the ball rolls.
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a = BALL.angle + i * Math.PI * 2 / 5 - Math.PI / 2;
      var px = cx + Math.cos(a) * 2.2, py = cy + Math.sin(a) * 2.2;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    // Outer patches at the rim, same rotation.
    for (var j = 0; j < 5; j++) {
      var b = BALL.angle + j * Math.PI * 2 / 5 + Math.PI / 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(b) * (r + 0.5), cy + Math.sin(b) * (r + 0.5), 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  }
  function drawSeesaw(px, py, angle) {
    ctx.fillStyle = "#3a3f4a";
    ctx.beginPath();
    ctx.moveTo(px, py + 6); ctx.lineTo(px + 5, py); ctx.lineTo(px + 10, py + 6); ctx.closePath(); ctx.fill();
    // Board as a stepped pixel line, so it stays chunky while it tilts.
    // At angle 0 this is exactly the old flat board.
    var cx = px + 5, tan = Math.tan(angle);
    ctx.fillStyle = "#2e9e5b";
    for (var xo = -13; xo <= 12; xo++) {
      var yo = Math.round(xo * tan);
      ctx.fillRect(cx + xo, py + yo - 1, 1, 2);
    }
    function seatAt(ox, oy) {
      var c = Math.cos(angle), s = Math.sin(angle);
      return { x: Math.round(ox * c - oy * s), y: Math.round(ox * s + oy * c) };
    }
    ctx.fillStyle = "#c0392b";
    var l = seatAt(-12, -2), r = seatAt(12, -2);
    ctx.fillRect(cx + l.x - 2, py + l.y - 1, 4, 2);
    ctx.fillRect(cx + r.x - 2, py + r.y - 1, 4, 2);
  }
  function drawRoundabout(cx, cy, angle) {
    ctx.fillStyle = "#c0392b";
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f2ead8";
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
    // Handles spin around the centre. At angle 0 these are exactly the
    // old north/south/east/west handles.
    ctx.fillStyle = "#3a3f4a";
    for (var k = 0; k < 4; k++) {
      var a = angle + k * Math.PI / 2;
      var hx = Math.round(cx + 8 * Math.cos(a)), hy = Math.round(cy + 8 * Math.sin(a));
      ctx.fillRect(hx - 1, hy - 1, 2, 2);
    }
  }
  function drawSwingSet(ox, oy, activeSeat, angle) {
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(ox, oy, 2, 12); ctx.fillRect(ox + 18, oy, 2, 12);
    ctx.fillRect(ox, oy, 20, 2);
    // Two seats hang from the bar. The ridden seat swings as a pendulum:
    // chains stay vertical but shift with the seat, and the seat rises
    // slightly at the extremes. At angle 0 this is exactly the old set.
    var seats = [
      { pivot: ox + 5, color: "#c0392b" },
      { pivot: ox + 14, color: "#2e6fb0" }
    ];
    seats.forEach(function (s, i) {
      var dx = 0, top = oy + 8;
      if (i === activeSeat) { dx = Math.round(6 * Math.sin(angle)); top = Math.round(oy + 2 + 6 * Math.cos(angle)); }
      ctx.fillStyle = "#9aa0ab";
      ctx.fillRect(s.pivot - 2 + dx, oy + 2, 1, top - (oy + 2));
      ctx.fillRect(s.pivot + 2 + dx, oy + 2, 1, top - (oy + 2));
      ctx.fillStyle = s.color; ctx.fillRect(s.pivot - 3 + dx, top, 6, 2);
    });
  }
  function drawSlide(ox, oy) {
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(ox, oy + 8, 4, 2); ctx.fillRect(ox + 3, oy + 5, 4, 2); ctx.fillRect(ox + 6, oy + 2, 4, 2);
    ctx.fillStyle = "#f6d743";
    ctx.fillRect(ox + 9, oy + 2, 3, 2); ctx.fillRect(ox + 11, oy + 4, 3, 2); ctx.fillRect(ox + 13, oy + 6, 3, 2); ctx.fillRect(ox + 15, oy + 8, 3, 2);
  }
  function drawSpringRider(cx, cy, active) {
    var rock = active && !reducedMotion ? Math.sin(playSeconds() * 5.2) * 2 : 0;
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(cx - 8, cy + 8, 16, 2);
    ctx.fillStyle = "#3a3f4a"; ctx.fillRect(cx - 6, cy + 7, 12, 2);
    ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + 7); ctx.lineTo(cx + 4, cy + 4); ctx.lineTo(cx - 4, cy + 1); ctx.lineTo(cx + 3 + rock, cy - 2);
    ctx.stroke();
    // Little horse: body, neck/head, mane, tail, saddle, handle.
    ctx.fillStyle = "#2e6fb0";
    ctx.fillRect(cx - 8 + rock, cy - 7, 15, 6);
    ctx.fillRect(cx + 5 + rock, cy - 12, 5, 7);
    ctx.fillRect(cx + 8 + rock, cy - 10, 4, 3);
    ctx.fillStyle = "#f6d743"; ctx.fillRect(cx + 3 + rock, cy - 13, 3, 7);
    ctx.fillStyle = "#c0392b"; ctx.fillRect(cx - 3 + rock, cy - 9, 7, 3);
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(cx - 10 + rock, cy - 8, 3, 5);
    ctx.fillRect(cx + 7 + rock, cy - 8, 5, 1);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(cx + 8 + rock, cy - 11, 1, 1);
  }
  function drawMonkeyBars(cx, cy, active) {
    // Tall frame: rungs at cy-19..cy-14, so the robot can hang below
    // them with hands overhead and feet clear of the ground (cy+12).
    ctx.fillStyle = "rgba(0,0,0,0.16)"; ctx.fillRect(cx - 18, cy + 12, 36, 2);
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(cx - 18, cy - 19, 2, 31); ctx.fillRect(cx + 16, cy - 19, 2, 31);
    ctx.fillRect(cx - 18, cy - 21, 36, 2);
    ctx.fillStyle = "#9aa0ab";
    for (var i = 0; i < 6; i++) ctx.fillRect(cx - 15 + i * 6, cy - 19, 2, 5);
    ctx.fillStyle = "#c0392b";
    ctx.fillRect(cx - 18, cy - 22, 4, 2); ctx.fillRect(cx + 14, cy - 22, 4, 2);
  }
  function drawBasketball(cx, cy, active) {
    ctx.fillStyle = "rgba(0,0,0,0.16)"; ctx.fillRect(cx - 4, cy + 13, 18, 2);
    ctx.fillStyle = "#3a3f4a"; ctx.fillRect(cx + 9, cy - 8, 2, 21);
    ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx + 1, cy - 14, 12, 9);
    ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 1; ctx.strokeRect(cx + 4.5, cy - 11.5, 6, 5);
    ctx.strokeStyle = "#e07b2a"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx + 2, cy - 5, 5, 1.8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 4); ctx.lineTo(cx, cy + 1); ctx.lineTo(cx + 2, cy - 4);
    ctx.moveTo(cx + 6, cy - 4); ctx.lineTo(cx + 4, cy + 1); ctx.lineTo(cx + 2, cy - 4);
    ctx.stroke();
    // Ball rests by the robot, then arcs through the hoop on a loop.
    var bx = cx - 11, by = cy + 10;
    if (active) {
      if (reducedMotion) { bx = cx + 2; by = cy - 6; }
      else {
        var bt = (playSeconds() % 1.8) / 1.8;
        if (bt < 0.55) {
          var u = bt / 0.55;
          bx = cx - 11 + 13 * u;
          by = cy + 6 - Math.sin(u * Math.PI) * 13 + u * u * 2;
        } else if (bt < 0.75) { bx = cx + 2; by = cy - 4 + (bt - 0.55) / 0.2 * 12; }
        else { bx = cx - 4 + (bt - 0.75) / 0.25 * -7; by = cy + 10 - Math.abs(Math.sin((bt - 0.75) / 0.25 * Math.PI)) * 3; }
      }
    }
    ctx.fillStyle = "#e07b2a"; ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7a3d12"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx - 3.5, by); ctx.lineTo(bx + 3.5, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, by - 3.5); ctx.lineTo(bx, by + 3.5); ctx.stroke();
  }
  function drawHopscotch(cx, cy) {
    var cells = [[0, 10], [-6, 3], [6, 3], [0, -4], [-6, -11], [6, -11]];
    ctx.fillStyle = "rgba(255,255,255,0.30)";
    cells.forEach(function (c) { ctx.fillRect(cx + c[0] - 5, cy + c[1] - 3, 10, 7); });
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.4;
    cells.forEach(function (c) { ctx.strokeRect(cx + c[0] - 5, cy + c[1] - 3, 10, 7); });
    ctx.fillStyle = "#3454e0"; ctx.font = "bold 6px system-ui, sans-serif"; ctx.textAlign = "center";
    cells.forEach(function (c, i) { ctx.fillText(String(i + 1), cx + c[0], cy + c[1] + 2); });
    ctx.textAlign = "left";
    ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(cx + 11, cy + 12, 2, 0, Math.PI * 2); ctx.fill();
  }
  function drawTrampoline(cx, cy, active) {
    var dip = active && !reducedMotion ? Math.max(0, Math.cos(playSeconds() * 3.4)) * 2 : 0;
    ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(cx, cy + 9, 17, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3a3f4a";
    ctx.fillRect(cx - 13, cy + 4, 2, 6); ctx.fillRect(cx + 11, cy + 4, 2, 6);
    ctx.fillStyle = "#2e6fb0"; ctx.beginPath(); ctx.ellipse(cx, cy + 3, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#17213a"; ctx.beginPath(); ctx.ellipse(cx, cy + 3 + dip * 0.4, 13, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(cx, cy + 3, 15, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  function drawFlowerBed(px, py, w) {
    ctx.fillStyle = "#7a5c38"; ctx.fillRect(px, py, w, 6);
    ctx.fillStyle = "#e86a92";
    ctx.fillRect(px + 3, py + 1, 1, 1); ctx.fillRect(px + 9, py + 3, 1, 1); ctx.fillRect(px + 15, py + 1, 1, 1);
    ctx.fillStyle = "#f6d743";
    ctx.fillRect(px + 6, py + 2, 1, 1); ctx.fillRect(px + 12, py + 4, 1, 1);
  }
  function drawPlots() {
    PLOTS.forEach(function (p) {
      var ox = p.x0 * TILE, oy = p.y0 * TILE;
      var w = (p.x1 - p.x0 + 1) * TILE, h = (p.y1 - p.y0 + 1) * TILE;
      if (p.ground) { ctx.fillStyle = p.ground; ctx.fillRect(ox, oy, w, h); }
      if (p.kind === "play") {
        // Fenced playground: rails and posts around the sand. Each
        // playground has its own three games (see PLAY_ITEMS).
        ctx.strokeStyle = "#8a5a3a"; ctx.lineWidth = 1;
        ctx.strokeRect(ox + 1, oy + 1, w - 2, h - 2);
        ctx.fillStyle = "#8a5a3a";
        for (var fx = 0; fx <= w; fx += 16) { ctx.fillRect(ox + fx, oy, 2, 4); ctx.fillRect(ox + fx, oy + h - 4, 2, 4); }
        for (var fy = 0; fy <= h; fy += 16) { ctx.fillRect(ox, oy + fy, 4, 2); ctx.fillRect(ox + w - 4, oy + fy, 4, 2); }
        // Draw this playground's three games from PLAY_ITEMS, so each
        // plot shows exactly the games assigned to it above.
        PLAY_ITEMS.forEach(function (it) {
          if (it.plot !== p) return;
          var active = playing && playing.item === it;
          if (it.type === "swing") {
            if (it.seat !== 0) return; // one set, two seats
            var swSeat = active ? it.seat : (playing && playing.item.type === "swing" && playing.item.plot === p ? playing.item.seat : -1);
            drawSwingSet(ox + 8, oy + 10, swSeat, swSeat >= 0 ? swingAngle() : 0);
          } else if (it.type === "slide") drawSlide(it.ox, it.oy);
          else if (it.type === "seesaw") drawSeesaw(it.pivotX - 5, it.pivotY, active ? seesawAngle() : 0);
          else if (it.type === "roundabout") drawRoundabout(it.cx, it.cy, active && !reducedMotion ? playSeconds() * 2.5 : 0);
          else if (it.type === "springrider") drawSpringRider(it.cx, it.cy, active);
          else if (it.type === "monkeybars") drawMonkeyBars(it.cx, it.cy, active);
          else if (it.type === "basketball") drawBasketball(it.cx, it.cy, active);
          else if (it.type === "hopscotch") drawHopscotch(it.cx, it.cy);
          else if (it.type === "trampoline") drawTrampoline(it.cx, it.cy, active);
        });
      } else if (p.kind === "work") {
        drawBench(ox + 36, oy + 20);
      } else if (p.kind === "garden") {
        drawFlowerBed(ox + 6, oy + 8, 28);
        drawBench(ox + 12, oy + 22);
      } else if (p.kind === "court") {
        drawBench(ox + 10, oy + 8);
        drawFlowerBed(ox + 8, oy + h - 10, 24);
      }
    });
  }
  function drawLamp(gx, gy) {
    var cx = gx * TILE + 8, base = gy * TILE + 16;
    ctx.fillStyle = "#3a3f4a"; ctx.fillRect(cx - 1, base - 12, 2, 12);
    ctx.fillStyle = night ? "#ffd97a" : "#2b2f3a"; ctx.fillRect(cx - 3, base - 15, 6, 3);
    ctx.fillStyle = night ? "#fff275" : "#9aa0ab"; ctx.fillRect(cx - 1, base - 14, 2, 2);
  }
  // Hidden treasure chest: a golden chest in the far corner. Closed
  // until found; lid raised with gold spilling out once opened.
  function drawChest(cx, cy, open) {
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    ctx.fillRect(cx - 10, cy + 8, 20, 2);
    if (open) {
      ctx.fillStyle = "#8a5a3a"; ctx.fillRect(cx - 9, cy - 2, 18, 10);
      ctx.fillStyle = "#fff275"; ctx.fillRect(cx - 7, cy - 2, 14, 3);
      ctx.fillStyle = "#e8b93c"; ctx.fillRect(cx - 9, cy - 2, 18, 1);
      ctx.fillStyle = "#6e4526"; ctx.fillRect(cx - 9, cy - 10, 18, 5);
      ctx.fillStyle = "#e8b93c"; ctx.fillRect(cx - 9, cy - 10, 18, 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 12, cy - 6, 1, 1); ctx.fillRect(cx + 11, cy - 4, 1, 1);
      ctx.fillRect(cx - 6, cy - 8, 1, 1); ctx.fillRect(cx + 5, cy - 12, 1, 1);
    } else {
      ctx.fillStyle = "#8a5a3a"; ctx.fillRect(cx - 9, cy - 6, 18, 14);
      ctx.fillStyle = "#6e4526"; ctx.fillRect(cx - 9, cy - 6, 18, 5);
      ctx.fillStyle = "#e8b93c";
      ctx.fillRect(cx - 9, cy - 1, 18, 1);
      ctx.fillRect(cx - 2, cy - 6, 4, 14);
      ctx.fillStyle = "#3a2a18"; ctx.fillRect(cx - 1, cy + 2, 2, 3);
    }
  }
  function drawDevWorkshop(b) {
    // Small bonus workshop: 3 tiles wide, blue roof, code window.
    var cx = b.x * TILE + 8, cy = b.y * TILE + 8;
    var H = bldgH(b), base = cy + 8, roofTop = base - H, wallTop = roofTop + 14;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 26, base + 1, 52, 3);
    ctx.fillStyle = "#efe6cc"; ctx.fillRect(cx - 24, wallTop, 48, H - 14);
    for (var row = 0; row < (H - 14) / 4; row++) {
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(cx - 24, wallTop + row * 4, 48, 1);
    }
    ctx.fillStyle = ROOF.devworkshop; ctx.fillRect(cx - 26, roofTop, 52, 14);
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    for (var sx = 0; sx < 52; sx += 8) ctx.fillRect(cx - 26 + sx, roofTop, 1, 14);
    ctx.fillRect(cx - 26, roofTop + 13, 52, 1);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(cx - 26, roofTop, 52, 2);
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.fillRect(cx - 24, wallTop, 48, 2);
    // Name on the roof band, two short lines.
    ctx.textAlign = "center";
    ctx.font = "bold 7px system-ui, sans-serif";
    ["Developer", "Workshop"].forEach(function (line, i) {
      ctx.lineWidth = 2; ctx.strokeStyle = "#17213a";
      ctx.strokeText(line, cx, roofTop + 7 + i * 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(line, cx, roofTop + 7 + i * 7);
    });
    ctx.textAlign = "left";
    // Code window: dark screen with bracket glyphs.
    ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 21, wallTop + 3, 17, 13);
    ctx.fillStyle = night ? "#ffd97a" : "#17213a"; ctx.fillRect(cx - 20, wallTop + 4, 15, 11);
    ctx.fillStyle = night ? "#17213a" : "#7ee2a8";
    ctx.font = "bold 7px monospace";
    ctx.fillText("</>", cx - 19, wallTop + 12);
    // Door and steps.
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx + 6, base - 15, 11, 15);
    ctx.fillStyle = "rgba(0,0,0,0.30)"; ctx.fillRect(cx + 11, base - 13, 1, 11);
    ctx.fillStyle = "#f6d743"; ctx.fillRect(cx + 8, base - 8, 1, 1);
    ctx.fillStyle = "#b8a98a"; ctx.fillRect(cx + 3, base, 17, 2);
    ctx.fillStyle = "#a99a7d"; ctx.fillRect(cx + 1, base + 2, 21, 2);
    // Sign board with the projects icon, west of the door.
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 36, base + 8, 16, 2);
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx - 29, base + 2, 2, 6);
    ctx.fillStyle = "#2f3b4d"; ctx.fillRect(cx - 36, base - 10, 16, 12);
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1;
    ctx.strokeRect(cx - 36, base - 10, 16, 12);
    drawCatIcon("projects", cx - 28, base - 4, 4);
    if (buildingVisited(b.bid)) {
      ctx.fillStyle = "#f6d743";
      ctx.beginPath(); ctx.arc(cx - 20, base - 10, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#16202f"; ctx.lineWidth = 1; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 22, base - 10); ctx.lineTo(cx - 20.5, base - 8.5); ctx.lineTo(cx - 18, base - 12);
      ctx.stroke();
    }
  }
  function drawBuilding(b) {
    if (b.shape === "devworkshop") { drawDevWorkshop(b); return; }
    var cx = b.x * TILE + 8, cy = b.y * TILE + 8;
    var H = bldgH(b), base = cy + 8, roofTop = base - H, wallTop = roofTop + 20;
    var roof = ROOF[b.shape];
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 40, base + 1, 80, 3);
    // Brick walls: mortar lines with offset vertical joints, like the
    // buildings in the reference screenshots.
    ctx.fillStyle = "#efe6cc"; ctx.fillRect(cx - 36, wallTop, 72, H - 20);
    for (var row = 0; row < (H - 20) / 4; row++) {
      var wy = wallTop + row * 4;
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.fillRect(cx - 36, wy, 72, 1);
      ctx.fillStyle = "rgba(0,0,0,0.10)";
      var off = (row % 2) * 4;
      for (var jx = off; jx < 72; jx += 8) ctx.fillRect(cx - 36 + jx, wy, 1, 4);
    }
    // Roof, different for each building type.
    if (b.shape === "hall") {
      // Stepped pediment roof: narrow at the apex, wide at the eaves.
      for (var s = 0; s < 4; s++) {
        var w = 44 + s * 12, x = cx - w / 2, y = roofTop + s * 5;
        ctx.fillStyle = roof; ctx.fillRect(x, y, w, 5);
        if (s % 2) { ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(x, y, w, 5); }
      }
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(cx - 22, roofTop, 44, 2);
    } else if (b.shape === "house") {
      // Steep pitched roof: narrow at the apex, wide at the eaves, with a
      // chimney sitting on the right-hand slope.
      for (var p = 0; p < 6; p++) {
        var w2 = 20 + p * 12, x2 = cx - w2 / 2, y2 = roofTop + p * 3;
        ctx.fillStyle = roof; ctx.fillRect(x2, y2, w2, 4);
        if (p % 2) { ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(x2, y2, w2, 4); }
      }
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(cx - 10, roofTop, 20, 2);
      ctx.fillStyle = "#8a5a3a"; ctx.fillRect(cx + 26, roofTop + 10, 5, 9);
    } else {
      // Flat shaded roof with an overhang: bright ridge, darker bands
      // toward the eaves, staggered shingle ticks, and a shadow on the wall.
      ctx.fillStyle = roof; ctx.fillRect(cx - 40, roofTop, 80, 20);
      for (var band = 0; band < 4; band++) {
        var by = roofTop + band * 5;
        ctx.fillStyle = "rgba(0,0,0,0.20)";
        for (var sx = (band % 2) * 4; sx < 80; sx += 8) ctx.fillRect(cx - 40 + sx, by, 1, 5);
        ctx.fillRect(cx - 40, by + 4, 80, 1);
      }
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(cx - 40, roofTop, 80, 2);
      if (b.shape === "office") { ctx.fillStyle = "#8d8d94"; ctx.fillRect(cx - 10, roofTop - 5, 12, 5); }
      if (b.shape === "workshop") { ctx.fillStyle = "#8d8d94"; ctx.fillRect(cx - 10, roofTop - 4, 12, 4); }
    }
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.fillRect(cx - 36, wallTop, 72, 2);
    // Windows with a cross frame, like the reference buildings.
    function win(wx, wy, w, h) {
      ctx.fillStyle = "#f2ead8"; ctx.fillRect(wx - 1, wy - 1, w + 2, h + 2);
      ctx.fillStyle = night ? "#ffd97a" : "#2a3a5e"; ctx.fillRect(wx, wy, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(wx + 6, wy, 1, h);
      ctx.fillRect(wx, wy + 6, w, 1);
      ctx.fillStyle = "#dfe9f5"; ctx.fillRect(wx + 1, wy + 1, 2, 2);
      ctx.fillStyle = "#b8a98a"; ctx.fillRect(wx - 1, wy + h + 1, w + 2, 1);
    }
    if (b.shape === "office") {
      [wallTop + 6, wallTop + 24].forEach(function (wy) {
        win(cx - 30, wy, 12, 12); win(cx - 6, wy, 12, 12); win(cx + 18, wy, 12, 12);
      });
    } else if (b.shape === "hall") {
      // Columns and two windows.
      ctx.fillStyle = "#f2ead8";
      [cx - 30, cx - 12, cx + 8, cx + 26].forEach(function (colX) {
        ctx.fillRect(colX, wallTop, 4, H - 20);
        ctx.fillRect(colX - 1, wallTop, 6, 2);
      });
      win(cx - 24, wallTop + 12, 10, 10); win(cx + 14, wallTop + 12, 10, 10);
    } else if (b.shape === "workshop") {
      // Wide workshop window and double doors.
      ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx - 25, wallTop + 5, 50, 14);
      ctx.fillStyle = night ? "#ffd97a" : "#2a3a5e"; ctx.fillRect(cx - 24, wallTop + 6, 48, 12);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(cx - 8, wallTop + 6, 1, 12);
      ctx.fillRect(cx + 8, wallTop + 6, 1, 12);
      ctx.fillStyle = "#dfe9f5"; ctx.fillRect(cx - 23, wallTop + 7, 2, 2);
      ctx.fillStyle = "#6b4a2f";
      ctx.fillRect(cx - 12, base - 16, 12, 16);
      ctx.fillRect(cx, base - 16, 12, 16);
      ctx.fillStyle = "rgba(0,0,0,0.30)"; ctx.fillRect(cx - 1, base - 14, 2, 12);
      ctx.fillStyle = "#f6d743";
      ctx.fillRect(cx - 3, base - 9, 1, 1);
      ctx.fillRect(cx + 2, base - 9, 1, 1);
    } else if (b.shape === "school") {
      win(cx - 30, wallTop + 8, 12, 12); win(cx - 6, wallTop + 8, 12, 12); win(cx + 18, wallTop + 8, 12, 12);
      // Gold school flag, plus a blue work flag on City University,
      // which holds both a degree and a workplace.
      ctx.fillStyle = "#1a2233"; ctx.fillRect(cx + 28, roofTop - 10, 1, 10);
      ctx.fillStyle = "#c9a227"; ctx.fillRect(cx + 29, roofTop - 10, 7, 4);
      if (b.bid === "cityu") {
        ctx.fillStyle = "#1a2233"; ctx.fillRect(cx - 32, roofTop - 10, 1, 10);
        ctx.fillStyle = "#3454e0"; ctx.fillRect(cx - 39, roofTop - 10, 7, 4);
      }
    } else if (b.shape === "post") {
      // Striped awning, windows, and a mailbox.
      for (var ax = cx - 32; ax < cx + 32; ax += 8) {
        ctx.fillStyle = "#5a7a9a"; ctx.fillRect(ax, wallTop + 2, 4, 6);
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(ax + 4, wallTop + 2, 4, 6);
      }
      win(cx - 30, wallTop + 12, 12, 12); win(cx + 18, wallTop + 12, 12, 12);
      ctx.fillStyle = "#2e6fb0"; ctx.fillRect(cx + 23, base - 10, 8, 10);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
      ctx.strokeRect(cx + 23.5, base - 10.5, 7, 9);
      ctx.fillStyle = "#f6d743"; ctx.fillRect(cx + 23, base - 10, 8, 2);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(cx + 25, base - 6, 4, 3);
      ctx.fillStyle = "#2e6fb0"; ctx.fillRect(cx + 26, base - 6, 2, 1);
      if (mailboxOpen) {
        // Door open, letter sticking out.
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(cx + 25, base - 14, 4, 6);
        ctx.fillStyle = "#3454e0"; ctx.fillRect(cx + 25, base - 12, 4, 1);
      }
    } else {
      win(cx - 30, wallTop + 6, 12, 12); win(cx + 18, wallTop + 6, 12, 12);
    }
    // Door with panels and two steps (the workshop already has double doors).
    if (b.shape !== "workshop") {
      ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx - 6, base - 16, 12, 16);
      ctx.fillStyle = "rgba(0,0,0,0.30)"; ctx.fillRect(cx - 1, base - 14, 1, 12);
      ctx.fillStyle = "#f6d743"; ctx.fillRect(cx + 4, base - 9, 1, 1);
    }
    ctx.fillStyle = "#b8a98a"; ctx.fillRect(cx - 9, base, 18, 2);
    ctx.fillStyle = "#a99a7d"; ctx.fillRect(cx - 11, base + 2, 22, 2);
    // Sign board in front, like the shop signs in the reference.
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 46, base + 8, 16, 2);
    ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx - 39, base + 2, 2, 6);
    ctx.fillStyle = "#2f3b4d"; ctx.fillRect(cx - 46, base - 10, 16, 12);
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1;
    ctx.strokeRect(cx - 46, base - 10, 16, 12);
    drawCatIcon(b.cat, cx - 38, base - 4, 4);
    // City University holds both a degree and a workplace, so it gets a
    // second sign on the other side showing the work icon.
    if (b.bid === "cityu") {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(cx + 30, base + 8, 16, 2);
      ctx.fillStyle = "#6b4a2f"; ctx.fillRect(cx + 37, base + 2, 2, 6);
      ctx.fillStyle = "#2f3b4d"; ctx.fillRect(cx + 30, base - 10, 16, 12);
      ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1;
      ctx.strokeRect(cx + 30, base - 10, 16, 12);
      drawCatIcon("work", cx + 38, base - 4, 4);
    }
    // Visited tick on the sign, like the tick on visited project files:
    // a gold badge on the sign's top-right corner once the building's
    // place has been visited.
    if (buildingVisited(b.bid)) {
      ctx.fillStyle = "#f6d743";
      ctx.beginPath(); ctx.arc(cx - 30, base - 10, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#16202f"; ctx.lineWidth = 1; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - 32, base - 10); ctx.lineTo(cx - 30.5, base - 8.5); ctx.lineTo(cx - 28, base - 12);
      ctx.stroke();
    }
    // Name painted on the building itself: on the roof band for flat
    // roofs, on a nameplate at the top of the wall for the hall, and on
    // a centred wall plate for the house.
    ctx.textAlign = "center";
    if (b.shape === "hall") {
      ctx.fillStyle = "#17213a"; ctx.fillRect(cx - 36, wallTop, 72, 11);
      ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1; ctx.strokeRect(cx - 36, wallTop, 72, 11);
      ctx.font = "bold 7px system-ui, sans-serif"; ctx.fillStyle = "#ffffff";
      ctx.fillText(b.label, cx, wallTop + 8);
    } else if (b.shape === "house") {
      ctx.fillStyle = "#17213a"; ctx.fillRect(cx - 20, wallTop + 2, 40, 10);
      ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1; ctx.strokeRect(cx - 20, wallTop + 2, 40, 10);
      ctx.font = "bold 7px system-ui, sans-serif"; ctx.fillStyle = "#ffffff";
      ctx.fillText(b.label, cx, wallTop + 9);
    } else {
      var nameLines = wrapLines(b.label, "bold 7px system-ui, sans-serif", 74, 2);
      var nameY = nameLines.length > 1 ? roofTop + 8 : roofTop + 13;
      nameLines.forEach(function (line, i) {
        ctx.lineWidth = 2; ctx.strokeStyle = "#17213a";
        ctx.strokeText(line, cx, nameY + i * 9);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(line, cx, nameY + i * 9);
      });
    }
    ctx.textAlign = "left";
  }
  function drawFile(f) {
    var cx = f.x * TILE + 8, cy = f.y * TILE + 8;
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(cx - 7, cy + 7, 14, 2);
    if (visited[f.id]) ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#fdfdf5"; ctx.fillRect(cx - 6, cy - 7, 12, 14);
    ctx.strokeStyle = "#1a2233"; ctx.lineWidth = 1;
    ctx.strokeRect(cx - 6, cy - 7, 12, 14);
    ctx.fillStyle = "#6a3fa0"; ctx.fillRect(cx - 6, cy - 7, 12, 3);
    ctx.fillStyle = "#e8e4da"; ctx.fillRect(cx + 3, cy - 7, 3, 3);
    ctx.fillStyle = "#9a9aa2";
    ctx.fillRect(cx - 4, cy - 1, 8, 1);
    ctx.fillRect(cx - 4, cy + 2, 8, 1);
    ctx.fillRect(cx - 4, cy + 5, 6, 1);
    ctx.globalAlpha = 1;
  }
  // The character is the pixel robot from the portfolio hero: dark navy
  // body, pale face screen, blue eyes, burnt-orange antenna bulb and
  // hand. It blinks on the same 9-second rhythm as the page robot, and
  // its antenna turns gold once the quest is complete.
  // Original pixel-style animals, each with a distinct silhouette.
  // Drawn facing right and mirrored by a.dir; bob/hop/flap freeze
  // under prefers-reduced-motion.
  function drawAnimal(a) {
    var t = reducedMotion ? 0 : a.phase;
    var hop = 0;
    if (!reducedMotion && a.moving) {
      if (a.kind === "rabbit") hop = Math.abs(Math.sin(t * 7)) * 3;
      else if (a.kind === "bird") hop = Math.abs(Math.sin(t * 9)) * 2 + 1;
      else if (a.kind === "duck") hop = Math.sin(t * 3) * 0.8;
      else hop = Math.abs(Math.sin(t * 8)) * 0.8;
    }
    var wag = reducedMotion ? 0 : Math.sin(t * 9) * 1.6;
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    ctx.beginPath(); ctx.ellipse(a.x, a.y + 7, 8, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(Math.round(a.x), Math.round(a.y - hop));
    ctx.scale(a.dir, 1);
    function R(c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
    if (a.kind === "cat") {
      R("#3a2a18", -6, 3, 2, 4); R("#3a2a18", 3, 3, 2, 4);
      R(a.color, -7, -3, 13, 7); R(a.color, 4, -8, 7, 7);
      R(a.color, 4, -11, 2, 3); R(a.color, 9, -11, 2, 3);
      R("#f2c49b", 5, -10, 1, 1); R("#f2c49b", 10, -10, 1, 1);
      R("#b45a18", -4, -3, 1, 5); R("#b45a18", -1, -3, 1, 5); R("#b45a18", 2, -3, 1, 5);
      ctx.strokeStyle = a.color; ctx.lineWidth = 2.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-7, -1); ctx.quadraticCurveTo(-12, -3, -11, -9 + wag * 0.4); ctx.stroke();
      R("#17213a", 9, -6, 1.4, 1.8); R("#e86a92", 11, -4, 1.4, 1);
    } else if (a.kind === "dog") {
      R("#6e4526", -6, 3, 2.4, 4); R("#6e4526", 3, 3, 2.4, 4);
      R(a.color, -8, -4, 14, 8); R("#f2ead8", -2, -1, 7, 5);
      R(a.color, 4, -9, 8, 8); R("#f2ead8", 9, -5, 5, 4);
      R("#6e4526", 4, -10, 4, 7); // floppy ear
      ctx.strokeStyle = a.color; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(-12, -7 + wag); ctx.stroke();
      R("#17213a", 8, -7, 1.5, 1.8); R("#17213a", 13, -5, 1.8, 1.8);
      R("#c0392b", 4, -2, 3, 2); // collar
    } else if (a.kind === "duck") {
      R("#8a8d94", -8, -3, 14, 7); R("#f2ead8", -4, -1, 8, 4);
      R("#6e4526", -6, -4, 7, 3); // wing
      R(a.color, 4, -9, 7, 8); R("#f6d743", 10, -6, 5, 2.4);
      R("#ffffff", 4, -2, 3, 2);
      ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(-2, 6, 10, 2.2, 0, 0, Math.PI * 2); ctx.stroke();
      R("#17213a", 8, -7, 1.4, 1.6);
    } else if (a.kind === "bird") {
      var flap = reducedMotion || !a.moving ? 0 : Math.sin(t * 16) * 3;
      R("#2b4a8f", -11, -4, 6, 2.4); // tail
      R(a.color, -7, -6, 13, 8); R("#f2ead8", -1, -2, 7, 4);
      R(a.color, 3, -11, 7, 7);
      ctx.fillStyle = "#5b83e8";
      ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(2, -8 - flap); ctx.lineTo(3, -1); ctx.closePath(); ctx.fill();
      R("#e07b2a", 10, -8, 4, 2);
      R("#17213a", 7, -9, 1.4, 1.6);
      R("#e07b2a", -2, 2, 1.2, 4); R("#e07b2a", 2, 2, 1.2, 4);
    } else if (a.kind === "rabbit") {
      R(a.color, -5, -14, 2.6, 9); R(a.color, -1, -15, 2.6, 10);
      R("#e8a0c0", -4.3, -13, 1.2, 6); R("#e8a0c0", -0.3, -14, 1.2, 7);
      R(a.color, -8, -4, 14, 8); R(a.color, 3, -8, 8, 8);
      R("#ffffff", -10, -3, 4, 4); // cottontail
      R("#d7dbe2", -2, -1, 7, 5);
      R("#8d939e", -6, 3, 6, 3); R("#8d939e", 3, 3, 5, 3);
      R("#17213a", 8, -6, 1.5, 1.8); R("#e86a92", 11, -4, 1.4, 1.2);
    } else { // fox
      R("#6e3418", -6, 3, 2.2, 4); R("#6e3418", 3, 3, 2.2, 4);
      R(a.color, -8, -4, 14, 8); R("#f2ead8", 0, -1, 6, 5);
      R(a.color, 4, -10, 8, 8); R("#f2ead8", 9, -5, 5, 4);
      R(a.color, 4, -14, 2.6, 5); R(a.color, 9, -14, 2.6, 5);
      R("#3a2a18", 4.6, -13, 1.2, 3); R("#3a2a18", 9.6, -13, 1.2, 3);
      ctx.strokeStyle = a.color; ctx.lineWidth = 4.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-8, -2); ctx.quadraticCurveTo(-13, -1, -14, -6 + wag * 0.3); ctx.stroke();
      ctx.strokeStyle = "#f2ead8"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-13.4, -4.6 + wag * 0.3); ctx.lineTo(-14, -6 + wag * 0.3); ctx.stroke();
      R("#17213a", 8, -8, 1.5, 1.8); R("#17213a", 13, -5, 1.8, 1.8);
    }
    ctx.restore();
  }
  function drawPlayer() {
    var ox = player.x - 7, top = player.y - 10;
    var swim = onWater();
    var frame = (!reducedMotion && player.moving) ? Math.floor(player.dist / 9) % 2 : 0;
    var bob = !swim && player.moving ? frame : 0;
    var liftL = !swim && player.moving ? (frame === 0 ? 0 : 1) : 0;
    var liftR = !swim && player.moving ? (frame === 0 ? 1 : 0) : 0;
    var ty = top - bob;
    if (swim && !reducedMotion) ty += Math.round(Math.sin(performance.now() / 300));
    var gold = allFound();
    var now = performance.now() % 9000;
    var eyeH = (now > 8460 && now < 8820) ? 1 : 2;
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    ctx.fillRect(player.x - 7, player.y + 8, 14, 2);
    var side = player.facing === "left" || player.facing === "right";
    var right = player.facing === "right";
    var hanging = !!(playing && playing.item && playing.item.type === "monkeybars");
    var hangPhase = reducedMotion ? 0 : playSeconds() * 6.2;
    // Antenna: navy stem, burnt-orange bulb (gold once the quest is done).
    // In profile the antenna leans toward the facing side.
    var antX = side ? (right ? ox + 8 : ox + 5) : ox + 6;
    ctx.fillStyle = "#17213a"; ctx.fillRect(antX, ty, 2, 2);
    // At night the antenna bulb glows yellow and pulses, like the robot
    // on the portfolio site does on dark backgrounds.
    if (night) {
      var pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin((performance.now() % 2200) / 2200 * Math.PI * 2);
      var hg = ctx.createRadialGradient(antX + 1, ty - 1, 1, antX + 1, ty - 1, 14);
      hg.addColorStop(0, "rgba(255, 242, 117, " + (0.35 + 0.25 * pulse) + ")");
      hg.addColorStop(1, "rgba(255, 242, 117, 0)");
      ctx.fillStyle = hg;
      ctx.fillRect(antX - 13, ty - 15, 28, 28);
    }
    ctx.fillStyle = night ? "#fff275" : gold ? "#f6d743" : "#b0451f"; ctx.fillRect(antX - 1, ty - 3, 4, 3);
    // Head: navy frame. Front view keeps the full face screen and both eyes;
    // back view shows the plain panel; side view is a true profile with the
    // face on the leading side, one eye at the front edge, and an ear tab
    // on the trailing side.
    ctx.fillStyle = "#17213a"; ctx.fillRect(ox + 1, ty + 2, 12, 7);
    if (player.facing === "up") {
      ctx.fillStyle = "#e7ebfb"; ctx.fillRect(ox + 2, ty + 3, 10, 5);
      ctx.fillStyle = "#9aa0ab"; ctx.fillRect(ox + 4, ty + 4, 6, 2);
    } else if (side) {
      var faceX = right ? ox + 6 : ox + 2;
      var eyeX = right ? ox + 9 : ox + 3;
      ctx.fillStyle = "#e7ebfb"; ctx.fillRect(faceX, ty + 3, 6, 5);
      ctx.fillStyle = "#3454e0"; ctx.fillRect(eyeX, ty + 4, 2, eyeH);
      ctx.fillStyle = "#17213a"; ctx.fillRect(eyeX, ty + 7, 2, 1);
      ctx.fillStyle = "#2b3648"; ctx.fillRect(right ? ox : ox + 13, ty + 4, 1, 2);
    } else {
      ctx.fillStyle = "#e7ebfb"; ctx.fillRect(ox + 2, ty + 3, 10, 5);
      ctx.fillStyle = "#3454e0";
      ctx.fillRect(ox + 3, ty + 4, 2, eyeH); ctx.fillRect(ox + 9, ty + 4, 2, eyeH);
      ctx.fillStyle = "#17213a"; ctx.fillRect(ox + 6, ty + 7, 2, 1);
    }
    // Body: navy torso, blue chest panel, cream light. In profile the panel
    // sits on the leading side.
    ctx.fillStyle = "#17213a"; ctx.fillRect(ox + 2, ty + 9, 10, 5);
    if (player.facing === "up") {
      ctx.fillStyle = "#9aa0ab"; ctx.fillRect(ox + 4, ty + 10, 6, 2);
    } else if (side) {
      var panelX = right ? ox + 7 : ox + 2;
      ctx.fillStyle = "#3454e0"; ctx.fillRect(panelX, ty + 10, 5, 3);
      ctx.fillStyle = night ? "#fff275" : gold ? "#f6d743" : "#f5f1e7"; ctx.fillRect(panelX + 2, ty + 11, 2, 1);
    } else {
      ctx.fillStyle = "#3454e0"; ctx.fillRect(ox + 3, ty + 10, 8, 3);
      ctx.fillStyle = night ? "#fff275" : gold ? "#f6d743" : "#f5f1e7"; ctx.fillRect(ox + 6, ty + 11, 2, 1);
    }
    // Arms: on the monkey bars both arms reach overhead and grip the
    // rungs, alternating hand-over-hand along the bar. Petting uses
    // that same back-and-forth rhythm with ONE arm only, at normal
    // arm length. Otherwise, in profile the far arm is shaded dark
    // and the near arm swings with the walk, burnt-orange hand on
    // the visible arm.
    var petting = !hanging && !swim && petAnim && performance.now() < petAnim.until ? petAnim : null;
    if (petting) {
      var pa2 = petting.animal;
      // Rigid arm, exactly the normal idle arm: 2px wide, 4px long
      // (idle arm rect is 2x4 from ty+10). It never stretches — the
      // robot stepped close enough to reach, and the stroke is the
      // arm rotating back and forth at the monkey-bars rhythm
      // (6.2 rad/s), not extending. Segment to the hand centre is
      // 3px; the round cap and 2x2 hand make the total 4px, same
      // as idle. Static angle under reduced motion.
      var nearShX = pa2.x >= player.x ? ox + 13 : ox + 1;
      var farShX = pa2.x >= player.x ? ox + 1 : ox + 13;
      var shY = ty + 10;
      var baseAng2 = Math.atan2((pa2.y - 6) - shY, (pa2.x + pa2.dir * 2) - nearShX);
      var petElapsed = Math.max(0, performance.now() - petting.start - (petting.stepDur || 0));
      var petPhase = reducedMotion ? 0 : petElapsed / 1000 * 6.2;
      var armAng = baseAng2 + (reducedMotion ? 0 : Math.sin(petPhase) * 0.6);
      var handX2 = nearShX + Math.cos(armAng) * 3;
      var handY2 = shY + Math.sin(armAng) * 3;
      // Other arm stays in its normal idle position.
      ctx.fillStyle = "#2b3648"; ctx.fillRect(farShX - 1, ty + 10, 2, 4);
      ctx.lineCap = "round"; ctx.lineWidth = 2;
      ctx.strokeStyle = "#17213a";
      ctx.beginPath(); ctx.moveTo(nearShX, shY); ctx.lineTo(handX2, handY2); ctx.stroke();
      ctx.fillStyle = "#b0451f"; ctx.fillRect(handX2 - 1, handY2 - 1, 2, 2);
    } else if (hanging) {
      var hDir = right ? 1 : -1;
      var gripY = playing.item.cy - 18;
      var reach = Math.sin(hangPhase) * 4;
      var nearHandX = player.x + hDir * (3 + reach);
      var farHandX = player.x + hDir * (3 - reach);
      ctx.lineCap = "round"; ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#2b3648";
      ctx.beginPath(); ctx.moveTo(player.x - hDir * 2, ty + 10); ctx.lineTo(farHandX, gripY); ctx.stroke();
      ctx.strokeStyle = "#17213a";
      ctx.beginPath(); ctx.moveTo(player.x + hDir * 3, ty + 10); ctx.lineTo(nearHandX, gripY); ctx.stroke();
      ctx.fillStyle = "#8a3418"; ctx.fillRect(farHandX - 1, gripY - 1, 3, 3);
      ctx.fillStyle = "#b0451f"; ctx.fillRect(nearHandX - 1, gripY - 1, 3, 3);
    } else if (side) {
      var farX = right ? ox : ox + 12;
      var nearX = right ? ox + 12 : ox;
      var nearLift = right ? liftR : liftL;
      ctx.fillStyle = "#2b3648"; ctx.fillRect(farX, ty + 10, 2, 4);
      ctx.fillStyle = "#17213a"; ctx.fillRect(nearX, ty + 10 - nearLift, 2, 4);
      ctx.fillStyle = "#b0451f"; ctx.fillRect(nearX, ty + 13 - nearLift, 2, 1);
    } else {
      ctx.fillStyle = "#17213a";
      ctx.fillRect(ox, ty + 10 - liftL, 2, 4);
      ctx.fillRect(ox + 12, ty + 10 - liftR, 2, 4);
      ctx.fillStyle = "#b0451f"; ctx.fillRect(ox + 12, ty + 13 - liftR, 2, 1);
    }
    // Legs and feet, stepping with the walk cycle. In profile the far leg
    // is shaded dark and the near leg steps.
    if (side) {
      var legSwing = hanging && !reducedMotion ? Math.round(Math.sin(hangPhase) * 2) : 0;
      var farLegX = (right ? ox + 3 : ox + 8) + legSwing;
      var nearLegX = (right ? ox + 8 : ox + 3) + legSwing;
      var farLift = right ? liftL : liftR;
      var nearLegLift = right ? liftR : liftL;
      ctx.fillStyle = "#2b3648";
      ctx.fillRect(farLegX, ty + 14, 3, 3);
      ctx.fillStyle = "#17213a";
      ctx.fillRect(nearLegX, ty + 14, 3, 3);
      ctx.fillStyle = "#2b3648";
      ctx.fillRect(farLegX, ty + 17 - farLift, 3, 1);
      ctx.fillRect(nearLegX, ty + 17 - nearLegLift, 3, 1);
    } else {
      ctx.fillStyle = "#17213a";
      ctx.fillRect(ox + 3, ty + 14, 3, 3);
      ctx.fillRect(ox + 8, ty + 14, 3, 3);
      ctx.fillStyle = "#2b3648";
      ctx.fillRect(ox + 3, ty + 17 - liftL, 3, 1);
      ctx.fillRect(ox + 8, ty + 17 - liftR, 3, 1);
    }
    // Swimming: chest-deep — only the head stays above the water, and
    // the arms paddle on the surface instead of swinging like a walk.
    // The walk cycle is already switched off above while swimming.
    if (swim) {
      var wy = ty + 9;
      ctx.fillStyle = "rgba(74, 144, 217, 0.55)";
      ctx.fillRect(ox - 1, wy, 16, 12);
      // Breaststroke pull: both arms reach out together and draw back
      // in, instead of flapping up and down in opposite phases.
      var ext = reducedMotion ? 1 : Math.round(Math.sin(performance.now() / 280) + 1);
      ctx.fillStyle = "#17213a";
      ctx.fillRect(ox - 2 - ext, wy + 2, 3 + ext, 2);
      ctx.fillRect(ox + 12, wy + 2, 3 + ext, 2);
      ctx.fillStyle = "#b0451f";
      ctx.fillRect(ox - 2 - ext, wy + 2, 1, 2);
      ctx.fillRect(ox + 14 + ext, wy + 2, 1, 2);
      var ph = reducedMotion ? 0.3 : (performance.now() % 1200) / 1200;
      for (var r = 0; r < 2; r++) {
        var p = (ph + r * 0.5) % 1;
        ctx.strokeStyle = "rgba(255, 255, 255, " + (0.65 * (1 - p)).toFixed(2) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(player.x, wy + 3, 11 + p * 7, 4 + p * 2, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  // ---- Resize ----
  // ---- Mini-map: terrain, buildings, files, player, and the camera view ----
  var MINITILE = 5; // minimap pixels per world tile
  function drawMinimap() {
    var m = minimapCtx;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.clearRect(0, 0, 220, 140);
    for (var ty = 0; ty < ROWS; ty++) {
      for (var tx = 0; tx < COLS; tx++) {
        var t = grid[ty][tx];
        m.fillStyle = t === PATH ? "#e3dbc5" : t === WATER ? "#6db3e8" : t === TREE ? "#2f7a3d" : t === ROCK ? "#9a9a9a" : t === FLOWER ? "#e8a0c0" : "#7fae6a";
        m.fillRect(tx * MINITILE, ty * MINITILE, MINITILE, MINITILE);
      }
    }
    BLDGS.forEach(function (b) {
      m.fillStyle = buildingVisited(b.bid) ? "#d9a441" : "#17213a";
      m.fillRect((b.x - bldgHalf(b)) * MINITILE, topTile(b) * MINITILE, (b.w || 5) * MINITILE, (b.y - topTile(b) + 1) * MINITILE);
    });
    PLACES.forEach(function (p) {
      if (p.kind !== "file") return;
      m.fillStyle = visited[p.id] ? "#d9a441" : "#ffffff";
      m.fillRect(p.x * MINITILE, p.y * MINITILE, MINITILE, MINITILE);
    });
    // Building names, each placed to stay clear of its neighbours.
    var labelSide = { cityu: "above", bs: "above", certs: "aboveRight", skills: "left", house: "above", post: "right", aank: "below", devshop: "below" };
    var labelText = { cityu: "CityU", bs: "Informatics", certs: "Cert Hall", skills: "Skills", house: "My House", post: "Contact", aank: "Aankhijhyal", devshop: "Dev Shop" };
    m.font = "bold 9px system-ui, sans-serif";
    BLDGS.forEach(function (b) {
      var rx = (b.x - bldgHalf(b)) * MINITILE, rw = (b.w || 5) * MINITILE, rt = topTile(b) * MINITILE, rb = (b.y + 1) * MINITILE;
      var side = labelSide[b.bid], tx, ty;
      if (side === "above") { m.textAlign = "left"; tx = rx; ty = rt - 4; }
      else if (side === "aboveRight") { m.textAlign = "right"; tx = rx + rw; ty = rt - 4; }
      else if (side === "left") { m.textAlign = "right"; tx = rx - 2; ty = rt + (rb - rt) / 2 + 3; }
      else if (side === "right") { m.textAlign = "left"; tx = rx + rw + 2; ty = rt + (rb - rt) / 2 + 3; }
      else { m.textAlign = "left"; tx = rx; ty = rb + 12; }
      m.lineWidth = 3; m.strokeStyle = "#17213a";
      m.strokeText(labelText[b.bid], tx, ty);
      m.fillStyle = "#ffffff";
      m.fillText(labelText[b.bid], tx, ty);
    });
    // Guide route on the map, matching the arrow above the player: a
    // dashed gold line from the player to the next place in quest order,
    // with a pulsing ring on that place.
    var target = !dialog ? currentGuideTarget() : null;
    if (target) {
      var gx = target.x * MINITILE + MINITILE / 2, gy = target.y * MINITILE + MINITILE / 2;
      var qx = player.x / TILE * MINITILE, qy = player.y / TILE * MINITILE;
      m.strokeStyle = "#f6d743"; m.lineWidth = 2; m.setLineDash([4, 3]);
      m.beginPath(); m.moveTo(qx, qy); m.lineTo(gx, gy); m.stroke();
      m.setLineDash([]);
      m.beginPath(); m.arc(gx, gy, reducedMotion ? 5 : 5 + Math.sin(performance.now() / 300) * 1.5, 0, Math.PI * 2); m.stroke();
    }
    // Camera view rectangle.
    var vw = VW / (zoom * SCALE), vh = VH / (zoom * SCALE);
    m.strokeStyle = "#ffffff"; m.lineWidth = 1;
    m.strokeRect(camX / TILE * MINITILE, camY / TILE * MINITILE, vw / TILE * MINITILE, vh / TILE * MINITILE);
    // Player dot.
    var px = player.x / TILE * MINITILE, py = player.y / TILE * MINITILE;
    m.fillStyle = "#ff5a3c";
    m.beginPath(); m.arc(px, py, 3, 0, Math.PI * 2); m.fill();
    m.strokeStyle = "#ffffff"; m.lineWidth = 1; m.stroke();
    if (night) { m.fillStyle = "rgba(8, 14, 40, 0.5)"; m.fillRect(0, 0, 220, 140); }
    // Interactive-element markers, drawn after the night dim.
    PLOTS.forEach(function (p) {
      if (p.kind !== "play") return;
      var mx = (p.x0 + p.x1 + 1) / 2 * MINITILE, my = (p.y0 + 2) * MINITILE;
      m.strokeStyle = "#17213a"; m.lineWidth = 1;
      if (p.bid === "cityu") {
        m.fillStyle = "#f6d743";
        m.beginPath(); m.arc(mx, my, 3, 0, Math.PI * 2); m.fill(); m.stroke();
      } else if (p.bid === "bs") {
        m.fillStyle = "#2fd4c4";
        m.beginPath(); m.moveTo(mx, my - 4); m.lineTo(mx + 4, my); m.lineTo(mx, my + 4); m.lineTo(mx - 4, my); m.closePath(); m.fill(); m.stroke();
      } else {
        m.fillStyle = "#ff7aa2";
        m.fillRect(mx - 3, my - 3, 6, 6); m.strokeRect(mx - 3, my - 3, 6, 6);
      }
    });
    m.fillStyle = "#ffffff";
    m.beginPath(); m.arc(BALL.x / TILE * MINITILE, BALL.y / TILE * MINITILE, 3, 0, Math.PI * 2); m.fill();
    m.strokeStyle = "#17213a"; m.lineWidth = 1; m.stroke();
    var mmc = mailboxCenter();
    m.fillStyle = "#78beff";
    m.beginPath(); m.arc(mmc.x / TILE * MINITILE, mmc.y / TILE * MINITILE, 3, 0, Math.PI * 2); m.fill();
    m.strokeStyle = "#ffffff"; m.lineWidth = 1; m.stroke();
    ANIMALS.forEach(function (a) {
      m.fillStyle = a.color;
      m.beginPath(); m.arc(a.x / TILE * MINITILE, a.y / TILE * MINITILE, 2.4, 0, Math.PI * 2); m.fill();
      m.strokeStyle = "#ffffff"; m.lineWidth = 1; m.stroke();
    });
    var mct = chestTile();
    if (mct && !chestOpened && allFound()) {
      m.fillStyle = "#f6d743";
      m.beginPath(); m.arc(mct.x * MINITILE + 2.5, mct.y * MINITILE + 2.5, 4, 0, Math.PI * 2); m.fill();
      m.strokeStyle = "#17213a"; m.stroke();
    }
  }

  // Next place in quest order: the first one not visited yet. Both the
  // arrow above the player and the route on the mini-map point at it.
  function nextQuestTarget() {
    for (var i = 0; i < QUEST_ORDER.length; i++) {
      var p = placeById(QUEST_ORDER[i]);
      if (p && !visited[p.id]) return p;
    }
    // Quest done and treasure still hidden: the chest is the last step.
    if (allFound() && !chestOpened) {
      var chestT = chestTile();
      if (chestT) return { id: "chest", label: "Treasure chest", x: chestT.x, y: chestT.y };
    }
    return null;
  }
  function currentGuideTarget() { return tourTarget() || nextQuestTarget(); }


  // ---- Play affordances: signs and proximity prompt ----
  // Drawn in screen space after the night dimming, so interactive
  // elements stay readable day and night. Pulse is static under
  // prefers-reduced-motion.
  var coarsePointer = false;
  try { coarsePointer = window.matchMedia("(pointer: coarse)").matches; } catch (e) {}
  function playSign(cx, cy, label) {
    var k = zoom * SCALE;
    var sx = (cx - camX) * k, sy = (cy - camY) * k;
    if (sx < -90 || sx > VW + 90 || sy < -40 || sy > VH + 40) return;
    ctx.font = "bold 11px system-ui, sans-serif";
    var tw = ctx.measureText(label).width;
    var pw = tw + 16, ph = 18;
    ctx.fillStyle = "rgba(22,32,47,0.92)";
    rr(sx - pw / 2, sy - ph / 2, pw, ph, 9); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.fillText(label, sx, sy + 4);
    ctx.textAlign = "left";
  }
  function nearWaterTile() {
    var tx = Math.floor(player.x / TILE), ty = Math.floor(player.y / TILE);
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var gx = tx + dx, gy = ty + dy;
      if (gx >= 0 && gy >= 0 && gx < COLS && gy < ROWS && grid[gy][gx] === WATER) return true;
    }
    return false;
  }
  function drawPlayAffordances(now) {
    var mc = mailboxCenter();
    var ct = chestTile();
    // Signs.
    PLOTS.forEach(function (p) {
      if (p.kind === "play") playSign((p.x0 + p.x1 + 1) / 2 * TILE, p.y0 * TILE - 8, p.name);
    });
    playSign(BALL.homeX, BALL.homeY - 20, "Soccer ball");
    playSign(BONUS.x * TILE + 8, BONUS.y * TILE - 34, "Developer Workshop \u00b7 Bonus");
    playSign(mc.x, mc.y - 20, "Mailbox");
    playSign(36 * TILE + 8, 9 * TILE - 14, "Pond \u2014 swim");
    playSign(6 * TILE + 8, 19 * TILE - 22, "Pond \u2014 swim");
    if (ct && !chestOpened && allFound()) playSign(ct.x * TILE + 8, ct.y * TILE - 14, "Treasure");
    // Heart after petting (the robot's arm stroke is in drawPlayer).
    ANIMALS.forEach(function (a) {
      if (performance.now() > a.happyUntil) return;
      var hx = (a.x - camX) * zoom * SCALE, hy = (a.y - 34 - camY) * zoom * SCALE;
      if (hx < -30 || hx > VW + 30 || hy < -30 || hy > VH + 30) return;
      ctx.fillStyle = "#ff7aa2";
      ctx.beginPath();
      ctx.moveTo(hx, hy + 7);
      ctx.bezierCurveTo(hx - 9, hy - 1, hx - 5, hy - 8, hx, hy - 3);
      ctx.bezierCurveTo(hx + 5, hy - 8, hx + 9, hy - 1, hx, hy + 7);
      ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.2; ctx.stroke();
    });
    if (petAnim && performance.now() >= petAnim.until) petAnim = null;
    // Proximity prompt: one unobtrusive pill, nearest interaction wins
    // in the same priority order as tryEnter.
    if (dialog || howtoOpen) { promptRect = null; return; }
    var prompt = null;
    var tap = coarsePointer;
    var nearAnimal = nearestAnimal(40), nearPlay = nearestPlayItem(40);
    var nearPlace = nearestPlace(48);
    var bd = ballDist();
    var playDist = nearPlay ? Math.hypot(playAnchor(nearPlay).x - player.x, playAnchor(nearPlay).y - player.y) : 1e9;
    var placeDist = nearPlace ? Math.hypot(nearPlace.x * TILE + 8 - player.x, nearPlace.y * TILE + 8 - player.y) : 1e9;
    var mailboxDist = Math.hypot(mc.x - player.x, mc.y - player.y);
    var chestDist = (ct && !chestOpened) ? Math.hypot(ct.x * TILE + 8 - player.x, ct.y * TILE + 8 - player.y) : 1e9;
    // Same decision order as tryEnter, so the prompt always names what
    // Space (or a tap) will actually do: ride, ball, pet, letter,
    // place, chest — nearest wins where tryEnter compares distances.
    if (playing) prompt = tap ? "Tap to hop off" : "Press Space to hop off";
    else if (nearPlay) {
      prompt = (nearAnimal && nearAnimal.dist < playDist)
        ? (tap ? "Tap to pet" : "Press Space to pet")
        : (tap ? "Tap to play" : "Press Space to play");
    }
    else if (bd <= 36 && bd <= playDist && (!nearAnimal || bd <= nearAnimal.dist) &&
             bd <= placeDist && bd <= mailboxDist && bd <= chestDist) {
      prompt = BALL.inWater ? (tap ? "Tap to retrieve ball" : "Press Space to retrieve ball") : (tap ? "Tap to kick" : "Press Space to kick");
    }
    else if (nearAnimal && nearAnimal.dist < placeDist && nearAnimal.dist < chestDist) {
      prompt = tap ? "Tap to pet" : "Press Space to pet";
    }
    else if (mailboxDist <= 36 && mailboxDist < placeDist && mailboxDist < chestDist) {
      prompt = tap ? "Tap mailbox to read the letter" : "Press Space to read the letter";
    }
    else if (nearPlace && placeDist <= chestDist) {
      prompt = tap ? "Tap to open" : "Press Space or tap to open";
    }
    else if (chestDist <= 48) prompt = tap ? "Tap the chest to open it" : "Press Space to open the chest";
    else if (onWater()) prompt = "Swimming \u2014 walk out at the edge";
    else if (nearWaterTile()) prompt = "Walk in to swim";
    if (!prompt) { promptRect = null; return; }
    ctx.font = "bold 14px system-ui, sans-serif";
    var tw = ctx.measureText(prompt).width;
    var pw = tw + 28, ph = 30;
    pw = Math.min(pw, VW - 24);
    var px = Math.max(12, VW / 2 - pw / 2);
    var py = VH - (coarsePointer || VW < 640 ? 168 : 92);
    if (VW < 640 && !minimapWrap.classList.contains("collapsed")) py -= 112;
    py = Math.max(112, py);
    // Remember where the pill is so handleTap can run the prompted
    // action instead of tapping through to the world behind it.
    promptRect = [px, py, px + pw, py + ph];
    ctx.fillStyle = "rgba(22,32,47,0.94)";
    rr(px, py, pw, ph, 15); ctx.fill();
    ctx.strokeStyle = "#f6d743"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    ctx.fillText(prompt, px + pw / 2, py + 20);
    ctx.textAlign = "left";
  }

  // ---- Guide arrow: a pill above the player pointing at the next place in quest order ----
  function drawGuideArrow(now) {
    if (dialog || howtoOpen) return;
    var best = currentGuideTarget();
    if (!best) return;
    var k = zoom * SCALE;
    var sx = (player.x - camX) * k, sy = (player.y - camY) * k;
    var label = (tourStep >= 0 ? "Tour " + (tourStep + 1) + "/2: " : "Next: ") + best.label;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.font = "bold 12px system-ui, sans-serif";
    var tw = ctx.measureText(label).width;
    var pw = tw + 34, ph = 24;
    var px = Math.max(8, Math.min(VW - pw - 8, sx - pw / 2));
    var py = Math.max(8, sy - 66 + Math.sin(now / 300) * 2);
    ctx.fillStyle = "rgba(22,32,47,0.92)";
    rr(px, py, pw, ph, 12); ctx.fill();
    var ang = Math.atan2(best.y * TILE + 8 - player.y, best.x * TILE + 8 - player.x);
    ctx.save();
    ctx.translate(px + 14, py + 12);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = "#f6d743";
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "left";
    ctx.fillText(label, px + 24, py + 16);
  }

  function resize() {
    var vv = window.visualViewport;
    VW = Math.round(vv && vv.width ? vv.width : window.innerWidth);
    VH = Math.round(vv && vv.height ? vv.height : window.innerHeight);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(VW * DPR);
    canvas.height = Math.round(VH * DPR);
    canvas.style.width = VW + "px";
    canvas.style.height = VH + "px";
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", function () { setTimeout(resize, 60); });
  if (window.visualViewport && window.visualViewport.addEventListener) {
    window.visualViewport.addEventListener("resize", resize);
  }
  resize();
  if (VW <= 500) setZoom(0.8); // wider view on portrait phones
  if (VH <= 500 && VW > 640) { minimapWrap.classList.add("collapsed"); minimapToggle.textContent = "+"; }
  // Stop iOS Safari page pinch/scroll gestures; game pinch is handled
  // on the canvas. Panels that scroll (how-to, quest) are exempt.
  document.addEventListener("touchmove", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest("#howto, #questPanel, #placesPanel, #dialogBody, #payoffToast")) return;
    if (e.preventDefault) e.preventDefault();
  }, { passive: false });
  document.addEventListener("gesturestart", function (e) { if (e.preventDefault) e.preventDefault(); });

  // Mini-map starts collapsed on narrow screens; the How to play popup
  // shows once, on first open, and can be reopened any time.
  if (VW <= 640) { minimapWrap.classList.add("collapsed"); minimapToggle.textContent = "+"; }
  var howtoSeen = false;
  try { howtoSeen = localStorage.getItem("portfolioQuestHowTo") === "1"; } catch (e) {}
  if (!howtoSeen) showHowto();

  // ---- Loop ----
  var last = performance.now();
  var lastStepDist = 0;
  var wasSwim = false;
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    player.moving = false;
    confetti.forEach(function (c) { c.age += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 150 * dt; });
    if (!dialog && !howtoOpen) { updateAnimals(dt); updateBall(dt); }
    // A slide is a short ride that ends by itself at the bottom.
    if (playing && playing.item.type === "slide" && playSeconds() >= 1.1) stopPlaying();
    if (!dialog && !howtoOpen && !playing) {
      var dx = 0, dy = 0;
      if (keys.left) dx -= 1;
      if (keys.right) dx += 1;
      if (keys.up) dy -= 1;
      if (keys.down) dy += 1;
      if (dx !== 0 || dy !== 0) {
        var len = Math.hypot(dx, dy);
        dx /= len; dy /= len;
      } else if (joy.active && (joy.x !== 0 || joy.y !== 0)) {
        dx = joy.x; dy = joy.y;
      }
      if (dx !== 0 || dy !== 0) {
        if (Math.abs(dy) > Math.abs(dx)) player.facing = dy < 0 ? "up" : "down";
        else player.facing = dx < 0 ? "left" : "right";
        var step = (onWater() ? 40 : 70) * dt;
        var nx = player.x + dx * step;
        var movedX = false, movedY = false;
        if (!collides(nx, player.y)) { player.dist += Math.abs(nx - player.x); player.x = nx; movedX = true; }
        var ny = player.y + dy * step;
        if (!collides(player.x, ny)) { player.dist += Math.abs(ny - player.y); player.y = ny; movedY = true; }
        // Walking into the ball kicks it; it never blocks the player.
        if ((movedX || movedY) && ballDist() < BALL.r + 7) kickBall(dx, dy);
        player.moving = movedX || movedY;
        if (player.moving && player.dist - lastStepDist >= 26) { lastStepDist = player.dist; SFX.step(); }
      }
      player.x = Math.max(8, Math.min(WORLD_W - 8, player.x));
      player.y = Math.max(8, Math.min(WORLD_H - 8, player.y));
    }
    // Petting step-in: a quick walk to right beside the animal, then
    // the short one-hand stroke (drawn in drawPlayer) takes over.
    if (petAnim && petAnim.stepDur > 0 && !petAnim.stepDone && !dialog && !howtoOpen) {
      var stepT = Math.min(1, (now - petAnim.start) / petAnim.stepDur);
      var ease = stepT * stepT * (3 - 2 * stepT);
      var prevX = player.x, prevY = player.y;
      player.x = petAnim.fromX + (petAnim.toX - petAnim.fromX) * ease;
      player.y = petAnim.fromY + (petAnim.toY - petAnim.fromY) * ease;
      player.dist += Math.hypot(player.x - prevX, player.y - prevY);
      player.moving = stepT < 1;
      if (stepT >= 1) petAnim.stepDone = true;
    }
    var swimNow = onWater();
    if (swimNow && !wasSwim) SFX.splash();
    wasSwim = swimNow;
    var W = VW, H = VH;
    var viewW = W / (zoom * SCALE), viewH = H / (zoom * SCALE);
    var totalW = WORLD_W + 128, totalH = WORLD_H + 128;
    var focusX = player.x + pan.x, focusY = player.y + pan.y;
    camX = viewW >= totalW ? -64 + (totalW - viewW) / 2 : Math.max(-64, Math.min(totalW - 64 - viewW, focusX - viewW / 2));
    camY = viewH >= totalH ? -64 + (totalH - viewH) / 2 : Math.max(-64, Math.min(totalH - 64 - viewH, focusY - viewH / 2));
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.scale(zoom * SCALE, zoom * SCALE);
    ctx.translate(-camX, -camY);
    var x0 = Math.max(0, Math.floor(camX / TILE)), x1 = Math.min(COLS - 1, Math.floor((camX + viewW) / TILE));
    var y0 = Math.max(0, Math.floor(camY / TILE)), y1 = Math.min(ROWS - 1, Math.floor((camY + viewH) / TILE));
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) drawTile(grid[ty][tx], tx, ty);
    }
    drawPlots();
    drawGoal();
    var drawables = [];
    for (var dty = y0; dty <= y1; dty++) {
      for (var dtx = x0; dtx <= x1; dtx++) {
        if (grid[dty][dtx] === TREE) drawables.push({ y: dty, x: dtx, kind: "tree" });
        else if (grid[dty][dtx] === ROCK) drawables.push({ y: dty, x: dtx, kind: "rock" });
      }
    }
    BLDGS.forEach(function (b) { drawables.push({ y: b.y, x: b.x, kind: "building", b: b }); });
    PLACES.forEach(function (p) {
      if (p.kind === "file") drawables.push({ y: p.y, x: p.x, kind: "file", p: p });
    });
    LAMPS.forEach(function (l) { drawables.push({ y: l.y, x: l.x, kind: "lamp", l: l }); });
    ANIMALS.forEach(function (a) { drawables.push({ y: a.y / TILE, x: a.x / TILE, kind: "animal", a: a }); });
    drawables.push({ y: BALL.y / TILE, x: BALL.x / TILE, kind: "ball" });
    var chestT = chestTile();
    if (chestT) drawables.push({ y: chestT.y, x: chestT.x, kind: "chest" });
    var ride = riderPos();
    // While petting, the robot stands close enough that the animal
    // sprite would cover its short arm; draw it just in front.
    var petDrawY = (!ride && petAnim && now < petAnim.until) ? petAnim.animal.y / TILE + 0.01 : null;
    drawables.push({ y: petDrawY !== null ? petDrawY : (ride ? ride.y : player.y) / TILE, x: (ride ? ride.x : player.x) / TILE, kind: "player" });
    drawables.sort(function (a, c) { return (a.y - c.y) || (a.x - c.x); });
    drawables.forEach(function (d) {
      if (d.kind === "building") drawBuilding(d.b);
      else if (d.kind === "file") drawFile(d.p);
      else if (d.kind === "tree") drawTree(d.x, d.y);
      else if (d.kind === "rock") drawRock(d.x, d.y);
      else if (d.kind === "lamp") drawLamp(d.l.x, d.l.y);
      else if (d.kind === "animal") drawAnimal(d.a);
      else if (d.kind === "ball") drawBall();
      else if (d.kind === "chest") drawChest(d.x * TILE + 8, d.y * TILE + 8, chestOpened);
      else if (ride) {
        var sx = player.x, sy = player.y, sf = player.facing, sm = player.moving;
        player.x = ride.x; player.y = ride.y; player.moving = false;
        // On the roundabout the robot rides a handle around the disc,
        // so its facing follows its direction of travel: clockwise,
        // down, left, up, right, at the disc's own spin rate.
        if (playing.item.type === "roundabout" && !reducedMotion) {
          player.facing = ["down", "left", "up", "right"][Math.floor(playSeconds() * 2.5 / (Math.PI / 2)) % 4];
        } else if (playing.item.type === "monkeybars") {
          var dirRate = 1.7;
          player.facing = Math.cos(playSeconds() * dirRate) >= 0 ? "right" : "left";
        } else if (playing.item.type === "basketball") player.facing = "right";
        else player.facing = "down";
        drawPlayer();
        // Sitting must read as sitting, not standing on the bench: draw
        // the bench front over the robot's legs, so only head and torso
        // show above the seat.
        if (playing.item.type === "bench") drawBench(playing.item.bx - 6, playing.item.seatTop + 3);
        player.x = sx; player.y = sy; player.facing = sf; player.moving = sm;
      }
      else drawPlayer();
    });
    ctx.restore();
    // Screen-space labels (crisp text, constant size at any zoom).
    var k = zoom * SCALE;
    // Night mode: dim the world, keep a warm pool of light around the
    // robot, and darken toward the edges. Labels, the guide arrow, and
    // dialogs are drawn after this, so they stay bright.
    if (night) {
      ctx.fillStyle = "rgba(8, 14, 40, 0.62)";
      ctx.fillRect(0, 0, W, H);
      var px = (player.x - camX) * k, py = (player.y - camY) * k;
      var glow = ctx.createRadialGradient(px, py, 24, px, py, 150);
      glow.addColorStop(0, "rgba(255, 214, 120, 0.22)");
      glow.addColorStop(0.55, "rgba(255, 214, 120, 0.06)");
      glow.addColorStop(1, "rgba(255, 214, 120, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(px - 150, py - 150, 300, 300);
      var vig = ctx.createRadialGradient(px, py, 90, px, py, Math.max(W, H) * 0.72);
      vig.addColorStop(0, "rgba(8, 14, 40, 0)");
      vig.addColorStop(1, "rgba(8, 14, 40, 0.68)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
      // Lampposts cast their own pools of light.
      LAMPS.forEach(function (l) {
        var sx = (l.x * TILE + 8 - camX) * k, sy = (l.y * TILE + 8 - camY) * k;
        if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) return;
        var lg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 70);
        lg.addColorStop(0, "rgba(255, 214, 120, 0.30)");
        lg.addColorStop(1, "rgba(255, 214, 120, 0)");
        ctx.fillStyle = lg;
        ctx.fillRect(sx - 70, sy - 70, 140, 140);
      });
      // Lit building names, repainted on top of the dimming: the painted
      // boards sit under the overlay and wash out grey, so each board is
      // redrawn here with glowing letters, same geometry as the boards.
      BLDGS.forEach(function (b) {
        var cx = b.x * TILE + 8, cy = b.y * TILE + 8;
        var BH = bldgH(b), base = cy + 8, roofTop = base - BH, wallTop = roofTop + 20;
        var bcx = (cx - camX) * k;
        if (bcx < -120 || bcx > W + 120) return;
        var font = "bold " + (7 * k) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.font = font;
        function litText(txt, tx, ty) {
          ctx.fillStyle = "#ffffff";
          ctx.save(); ctx.shadowColor = "rgba(255, 217, 122, 1)"; ctx.shadowBlur = 18;
          ctx.fillText(txt, tx, ty);
          ctx.fillText(txt, tx, ty);
          ctx.restore();
          ctx.fillText(txt, tx, ty);
        }
        // The sign tick, repainted bright so the dimming does not wash
        // it out like it did the painted names.
        if (buildingVisited(b.bid)) {
          var tickOff = b.shape === "devworkshop" ? 20 : 30;
          var tx = (cx - tickOff - camX) * k, ty = (base - 10 - camY) * k;
          if (tx > -20 && tx < W + 20 && ty > -20 && ty < H + 20) {
            ctx.fillStyle = "#f6d743";
            ctx.beginPath(); ctx.arc(tx, ty, 4 * k, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "#16202f"; ctx.lineWidth = 1 * k; ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(tx - 2 * k, ty); ctx.lineTo(tx - 0.5 * k, ty + 1.5 * k); ctx.lineTo(tx + 2 * k, ty - 2 * k);
            ctx.stroke();
          }
        }
        if (b.shape === "hall") {
          if ((wallTop + 11 - camY) * k < -20 || (wallTop - camY) * k > H + 20) return;
          litText(b.label, bcx, (wallTop + 8 - camY) * k);
        } else if (b.shape === "house") {
          if ((wallTop + 12 - camY) * k < -20 || (wallTop + 2 - camY) * k > H + 20) return;
          litText(b.label, bcx, (wallTop + 9 - camY) * k);
        } else {
          var nameLines = b.shape === "devworkshop" ? ["Developer", "Workshop"] : wrapLines(b.label, font, 74 * k, 2);
          var nameY = b.shape === "devworkshop" ? roofTop + 7 : (nameLines.length > 1 ? roofTop + 8 : roofTop + 13);
          var stripY = nameLines.length > 1 ? roofTop : roofTop + 4;
          var stripH = nameLines.length > 1 ? 20 : 12;
          if ((stripY + stripH - camY) * k < -20 || (stripY - camY) * k > H + 20) return;
          nameLines.forEach(function (line, i) {
            litText(line, bcx, (nameY + i * (b.shape === "devworkshop" ? 7 : 9) - camY) * k);
          });
        }
      });
      // Fireflies: drifting, blinking sparks over the dark town.
      if (!FIREFLIES) FIREFLIES = buildFireflies();
      var ft = reducedMotion ? 0 : performance.now() / 1000;
      FIREFLIES.forEach(function (f) {
        var fx = (f.bx + Math.sin(ft * f.sp + f.ph) * f.rx - camX) * k;
        var fy = (f.by + Math.cos(ft * f.sp * 0.8 + f.ph) * f.ry - camY) * k;
        if (fx < -20 || fx > W + 20 || fy < -20 || fy > H + 20) return;
        var blink = Math.pow(Math.max(0, Math.sin(ft * f.bf + f.bp)), 2);
        if (blink < 0.05) return;
        var hg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 12);
        hg.addColorStop(0, "rgba(230, 255, 150, " + (0.5 * blink) + ")");
        hg.addColorStop(1, "rgba(230, 255, 150, 0)");
        ctx.fillStyle = hg;
        ctx.fillRect(fx - 12, fy - 12, 24, 24);
        ctx.fillStyle = "#f2ffb0";
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      });
      ctx.textAlign = "left";
    }
    PLACES.forEach(function (p) {
      if (p.kind !== "file") return;
      var fx = p.x * TILE + 8, fy = p.y * TILE + 8;
      var lx = (fx - camX) * k, ly = (fy - 22 - camY) * k;
      if (lx > -160 && lx < W + 160 && ly > -40 && ly < H + 40) {
        drawLabelPillScreen(lx, ly, p.label, p.cat, !!visited[p.id], 12);
      }
    });
    drawPlayAffordances(now);
    drawGoalBanner(now);
    drawGuideArrow(now);
    if (!minimapWrap.classList.contains("collapsed")) drawMinimap();
    // First fully drawn frame: the game is alive, so the static
    // loading screen can go away. If the script died before this,
    // the screen stays as the failure notice.
    if (loadMsgEl) loadMsgEl.hidden = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
