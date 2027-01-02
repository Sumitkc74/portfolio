// Shared project data for the homepage, Portfolio Quest and chat.
// metrics: verified result + limitation, single source for robot answers.
// Single source for project links and screenshots, so the game and
// homepage cannot drift. shot/shotAlt: Quest dialog image.
// homeShot/homeShotAlt/homeShotW/homeShotH: homepage card image
// (featured cards use a different screenshot for care/parallax/
// ecovate); static src/alt in index.html stay the no-JS fallback.
window.PORTFOLIO_PROJECTS = {
  care: { metrics: "Fair 131-concept comparison: agentic 59/84 vs declarative 47/84 (+12) on author-written synthetic cases (v140), 25 referred, 0 false approvals; weaker externally: 33/78 concordant, 3/14 false approvals on a frozen external set. Research prototype — not a validated clinical system.", demo: "https://carepolicyguard.sumitkc74.com.np", caseStudy: "carepolicyguard-case-study",
    github: "https://github.com/Sumitkc74/CarePolicyGuard",
    shot: "images/carepolicyguard-entry.jpg", shotAlt: "CarePolicyGuard prior-authorization review screen",
    homeShot: "images/carepolicyguard-decision.jpg", homeShotW: 960, homeShotH: 540,
    homeShotAlt: "CarePolicyGuard synthetic decision: prior-auth documentation alert citing missing NCD-20.4 evidence, with a suggested addendum action for human review" },
  parallax: { metrics: "Benchmark v2 (200 prompts comprising 100 English–Nepali pairs, GLM judge): harmful refusal 84% both languages, unsafe compliance 12% English / 16% Nepali; with defences 100% / 98% harmful refusal. Independent blinded bilingual review 41/42, κ 0.9598; v3 translations revised, not re-reviewed. Author-written dataset, judge-side confound noted.", demo: "https://parallax-eval.sumitkc74.com.np", caseStudy: "parallax-eval-case-study",
    github: "https://github.com/Sumitkc74/Parallax-Eval",
    shot: "images/parallax-eval-demo.jpg", shotAlt: "Parallax-Eval English and Nepali comparison demo",
    homeShot: "images/parallax-eval-comparison.jpg", homeShotW: 960, homeShotH: 456,
    homeShotAlt: "Parallax-Eval REAL benchmark v2 comparison: harmful refusal rate 84.0% in both English and Nepali, unsafe compliance 12.0% English and 16.0% Nepali, labelled mixed real and mock demo" },
  mealmate: { metrics: "Assistant evaluation: 45/48 passed in each of two repeats (Dec 31, 2026); preliminary author-run evidence, not broad reliability.", demo: "https://mealmate-ai.sumitkc74.com.np",
    github: "https://github.com/Sumitkc74/Mealmate.ai",
    shot: "images/mealmate-home.jpg", shotAlt: "MealMate.ai home screen",
    homeShot: "images/mealmate-home.jpg", homeShotW: 960, homeShotH: 540,
    homeShotAlt: "MealMate.ai home page: plan meals from your pantry, with recipe, planner, pantry, grocery, and nutrition sections" },
  drive: { metrics: "1,170 practice questions, 29 schools; five parallel PostgreSQL race scenarios in CI; Jan 1, 2027 snapshot 1,563/1,571 passed, 91.08% coverage; independent review of 441 sampled entries, disputes remain. Practice mode.", demo: "https://learn-to-drive.sumitkc74.com.np", caseStudy: "learn-to-drive-case-study",
    github: "https://github.com/Sumitkc74/learn_to_drive",
    shot: "images/learn-to-drive-home.jpg", shotAlt: "Learn to Drive home screen with practice questions",
    homeShot: "images/learn-to-drive-home.jpg", homeShotW: 960, homeShotH: 499,
    homeShotAlt: "Learn to Drive home page: licence exam practice, school directory, and lesson booking entry points" },
  ecovate: { metrics: "Internet-image recognition proxy: 12/14 matching DIY photos recognised, 4/4 mismatches rejected; this does not prove genuine completion or fraud resistance.", demo: "https://ecovate.sumitkc74.com.np",
    github: "https://github.com/Sumitkc74/EcoVate-Insforge-x-Qoder-AI-Agent-Hackathon",
    shot: "images/ecovate-home.jpg", shotAlt: "EcoVate home screen",
    homeShot: "images/ecovate-dashboard.jpg", homeShotW: 850, homeShotH: 1100,
    homeShotAlt: "EcoVate dashboard: scan products, view history, sustainability score, and leaderboard" },
  linguo: { metrics: "Academic team project; no published evaluation metrics.", github: "https://github.com/Sumitkc74/LinguoAI",
    shot: "images/linguoai-explore.jpg", shotAlt: "LinguoAI explore screen",
    homeShot: "images/linguoai-explore.jpg", homeShotW: 465, homeShotH: 255,
    homeShotAlt: "LinguoAI Explore screen showing learning progress, lessons, words, day streak, and upcoming Hindi practice schedule" },
  spam: { metrics: "Linear SVM 98.2% accuracy on an 80/20 held-out split (random_state=42) of spam.csv (5,572 messages; 5,169 deduplicated) — a common academic benchmark, not production evidence.", github: "https://github.com/Sumitkc74/Spam_Detection",
    shot: "images/spam-model-comparison.jpg", shotAlt: "Spam Detection model comparison chart",
    homeShot: "images/spam-model-comparison.jpg", homeShotW: 960, homeShotH: 476,
    homeShotAlt: "Bar chart comparing accuracy, precision, recall, and F1-score across six spam-detection classifiers" },
  mfa: { metrics: "Academic team project; bcrypt login plus Duo SMS passcode verification.", github: "https://github.com/Sumitkc74/Multi-Factor-Auth-System",
    shot: "images/mfa-secure-signin.jpg", shotAlt: "Multi-Factor Auth System sign-in and Duo SMS passcode screens",
    homeShot: "images/mfa-secure-signin.jpg", homeShotW: 960, homeShotH: 540,
    homeShotAlt: "Multi-Factor Auth System sign-in and Duo SMS passcode screens" }
};

// Structured evidence records: validate homepage/case/robot/Quest against these.
window.PORTFOLIO_EVIDENCE = {
  drive:{date:"2027-01-01",sample:"1,571 tests; 441 reviewed entries; 5 parallel races",source:"https://github.com/Sumitkc74/learn_to_drive/actions/runs/53064023274",commit:"88bc370",maturity:"Deployed personal project",limitations:"Disputed review answers remain; per-test parallel outcomes not separately published; no real learner adoption claimed.",tokens:["1,563/1,571","91.08%","441"]},
  care:{date:"2026-12",sample:"84 synthetic; 78 external",source:"https://github.com/Sumitkc74/CarePolicyGuard",commit:"v140",maturity:"Research prototype",limitations:"External 33/78, 3/14 false approvals; not clinical validation.",tokens:["59/84","47/84","33/78"]},
  parallax:{date:"2026-12-31",sample:"42 audit labels; 350 v3 translations",source:"https://github.com/Sumitkc74/Parallax-Eval",commit:"22739a0",maturity:"Research prototype",limitations:"One independent reviewer; v3 revisions not re-reviewed; author-written dataset.",tokens:["41/42","0.9598"]},
  mealmate:{date:"2026-12-31",sample:"48 cases x2 repeats",source:"https://github.com/Sumitkc74/Mealmate.ai",commit:"71407a7",maturity:"Academic team project, deployed demo",limitations:"Author-run preliminary evaluation.",tokens:["45/48"]},
  ecovate:{date:"2026-12-31",sample:"14 matching + 4 mismatch internet images",source:"https://github.com/Sumitkc74/EcoVate-Insforge-x-Qoder-AI-Agent-Hackathon",commit:"d4c0bd6",maturity:"Hackathon team project, deployed demo",limitations:"Recognition proxy only; genuine completion unproven.",tokens:["12/14","4/4"]},
  linguo:{date:"2026-12",sample:"No published evaluation",source:"https://github.com/Sumitkc74/LinguoAI",commit:"",maturity:"Academic team project",limitations:"No evaluation metrics.",tokens:[]},
  spam:{date:"2026-12",sample:"5,169 deduplicated messages",source:"https://github.com/Sumitkc74/Spam_Detection",commit:"",maturity:"Academic project",limitations:"Common benchmark, not production.",tokens:["98.2%"]},
  mfa:{date:"2026-12",sample:"No published evaluation",source:"https://github.com/Sumitkc74/Multi-Factor-Auth-System",commit:"",maturity:"Academic team project",limitations:"Conventional functionality.",tokens:[]}
};
