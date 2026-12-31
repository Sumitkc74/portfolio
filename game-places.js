// Portfolio Quest places: the 15 quest places, bonuses, quest order,
// short overviews and dialog text. Links/screenshots are overridden by
// project-data.js in game.js, so they cannot drift from the homepage.
(function () {
  "use strict";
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
    link: "index.html#experience", linkLabel: "See experience" },
  { id: "skills", cat: "skills", kind: "building", bid: "skills", label: "Skills Center", title: "Skills", x: 12, y: 19,
    body: "• Languages: Python, Java, C#, PHP, JavaScript, TypeScript, R, Dart, SQL, HTML, CSS\n• Frameworks: FastAPI, React, Next.js, Flutter, Node.js, Express, Laravel, Flask\n• AI and ML: RAG architecture, LangGraph multi-agent systems, recommender systems (TF-IDF, LSA), scikit-learn, LLM evaluation, Gemini API\n• Cloud and DevOps: AWS (EC2, S3, Lambda), Azure, Docker, GitHub Actions, REST APIs\n• Databases: MySQL, PostgreSQL, MongoDB, SQLite",
    link: "index.html#skills", linkLabel: "See skills" },
  { id: "certs", cat: "certs", kind: "building", bid: "certs", label: "Cert Hall", title: "Certifications", x: 8, y: 11,
    body: "• Microsoft Certified: SQL AI Developer Associate\n• Microsoft Certified: Fabric Data Engineer Associate\n• Microsoft Certified: Azure Administrator Associate\n• Microsoft Certified: Azure AI Fundamentals\n• Microsoft Certified: Azure Data Fundamentals\n• Each badge on the main portfolio links to its verification page",
    link: "index.html#certifications", linkLabel: "See certifications" },
  { id: "house", cat: "home", kind: "building", bid: "house", label: "My House", title: "About Sumit", x: 19, y: 19,
    body: "• Software Engineer (backend & full-stack systems; applied AI specialization) based in Seattle, WA, open to relocation and remote work\n• Builds backend and full-stack systems: production web platforms, payment and booking integrations, AWS cloud; applied AI as a specialization\n• Focused on reliable, well-tested software that cuts manual work and improves performance\n• M.S. Computer Science Dec 2026, " + AVAIL },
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
    body: "• Solo project\n• Driving-school platform for Nepal: 29 schools in the demo directory, enrollment, lesson booking, waitlists with 24-hour seat offers\n• Concurrent booking handled with database transactions, constraints and locks, designed so two learners cannot take the same seat (parallel-process test still pending)\n• 1,170 English/Nepali practice questions (live count, Dec 29, 2026), timed mock exams, Gemini tutor; Laravel and Flutter\n• 1,292 backend test methods; CI runs the suite on SQLite and PostgreSQL 16, which exercises the PostgreSQL advisory-lock path, but there is no true parallel-process concurrency test yet\n• Answer keys and translations human-reviewed by a single rater (the author)\n• Practice mode with simulated payments" },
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
// Extra project from the main portfolio, like the Workshop a bonus
// file that never counts toward the 15 quest places.
var MFA = { id: "mfa", cat: "projects", kind: "file", bonus: true, label: "Multi-Factor Auth",
  title: "Multi-Factor Auth System", x: 41, y: 5,
  github: "https://github.com/Sumitkc74/Multi-Factor-Auth-System",
  body: "• Team project with Shila Jahanbin and Sai Shruthi Sridhar\n• Secure mobile sign-in with bcrypt password login and Duo Security SMS passcode verification\n• Flask, React Native (Expo), MongoDB, Duo Security, bcrypt\n• Sumit's contribution: the Expo client and login flow, registration with MongoDB user storage, and the Duo provisioning, SMS, and OTP integration connecting the screens to Flask" };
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
  drive: "Learners, driving schools and admins need one place for exam practice, scheduling and student records. I built a Laravel and Flutter platform with 1,170 English/Nepali practice questions, timed mock exams, a Gemini tutor for follow-up questions, school enrollment, and lesson booking handling cancellations and time-limited seat offers to waitlisted learners. It now runs in clearly labelled practice mode with simulated payments.",
  ecovate: "People often do not know whether an item can be reused or how to turn it into something useful. With my team, I built a hackathon platform that turns an item photo into a reuse plan through coordinated AI agents for vision analysis, sustainability research and DIY recommendations. Completed projects are verified from a photo showing the server-issued challenge code before points are awarded.",
  linguo: "Language learners need speaking, listening and reading practice with feedback. With my team, I built a React Native and Node.js app with an interactive curriculum, an AI conversation partner, pronunciation feedback and adaptive progress tracking. The result is a mobile tutor learners can practice with through conversation.",
  spam: "SMS spam filters need to catch unwanted messages without blocking legitimate ones. With my team, I compared six classifiers using Bag-of-Words and TF-IDF text features. A Linear SVM was selected at 98.2% accuracy on an 80/20 held-out test split (random_state=42) of the spam.csv SMS dataset (5,572 messages; 5,169 after deduplication), with the best precision and recall balance.",
  mfa: "A password alone is a weak lock for a mobile account. With my team, I built secure mobile sign-in with bcrypt password login plus Duo Security SMS passcode verification, connecting an Expo client to Flask and MongoDB. My part was the client and login flow, registration, and the Duo provisioning, SMS and OTP integration."
};
function dialogFor(entry) {
  if (entry.bid === "cityu") {
    return { title: "City University of Seattle — M.S. and Teaching Assistant",
      overview: "City University of Seattle — M.S. in Computer Science (4.0 GPA, December 2026) and Teaching Assistant since October 2025.",
      body: "Degree\n" + MS_BODY + "\n\nTeaching Assistant\n" + TA_BODY,
      link: "index.html#experience", linkLabel: "See experience" };
  }
  return { title: entry.title, overview: OVERVIEWS[entry.id] || entry.body,
    body: entry.body, link: entry.link, linkLabel: entry.linkLabel, demo: entry.demo, github: entry.github,
    shot: entry.shot, shotAlt: entry.shotAlt,
    source: entry.source, linkedin: entry.linkedin, contact: entry.id === "post", bonus: !!entry.bonus };
}

  window.QuestPlaces = { PLACES: PLACES, BONUS: BONUS, MFA: MFA,
    QUEST_ORDER: QUEST_ORDER, OVERVIEWS: OVERVIEWS, dialogFor: dialogFor };
})();
