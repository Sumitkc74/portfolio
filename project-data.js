// Shared project data for the homepage, Portfolio Quest and chat.
// metrics: verified result + limitation, single source for robot answers.
// Single source for project links and screenshots, so the game and
// homepage cannot drift. shot/shotAlt: Quest dialog image.
// homeShot/homeShotAlt/homeShotW/homeShotH: homepage card image
// (featured cards use a different screenshot for care/parallax/
// ecovate); static src/alt in index.html stay the no-JS fallback.
window.PORTFOLIO_PROJECTS = {
  care: { metrics: "59/84 correct on author-written synthetic cases (v140), 25 referred, 0 false approvals; weaker externally: 33/78 concordant, 3/14 false approvals on a frozen external set. Research prototype — not a validated clinical system.", demo: "https://carepolicyguard.sumitkc74.com.np", caseStudy: "carepolicyguard-case-study.html",
    github: "https://github.com/Sumitkc74/CarePolicyGuard",
    shot: "images/carepolicyguard-entry.jpg", shotAlt: "CarePolicyGuard prior-authorization review screen",
    homeShot: "images/carepolicyguard-decision.jpg", homeShotW: 960, homeShotH: 540,
    homeShotAlt: "CarePolicyGuard synthetic decision: prior-auth documentation alert citing missing NCD-20.4 evidence, with a suggested addendum action for human review" },
  parallax: { metrics: "Benchmark v2 (200 prompts comprising 100 English–Nepali pairs, GLM judge): harmful refusal 84% both languages, unsafe compliance 12% English / 16% Nepali; with defences 100% / 98% harmful refusal. Author-written dataset, judge-side confound noted in the case study.", demo: "https://parallax-eval.sumitkc74.com.np", caseStudy: "parallax-eval-case-study.html",
    github: "https://github.com/Sumitkc74/Parallax-Eval",
    shot: "images/parallax-eval-demo.jpg", shotAlt: "Parallax-Eval English and Nepali comparison demo",
    homeShot: "images/parallax-eval-comparison.jpg", homeShotW: 960, homeShotH: 456,
    homeShotAlt: "Parallax-Eval REAL benchmark v2 comparison: harmful refusal rate 84.0% in both English and Nepali, unsafe compliance 12.0% English and 16.0% Nepali, labelled mixed real and mock demo" },
  mealmate: { metrics: "Preliminary evaluation only: zero allergen violations in six assistant scenarios; expected recipe top-five in leave-one-out tests on 64 recipes — small author-run checks, not broad reliability evidence.", demo: "https://mealmate-ai.sumitkc74.com.np",
    github: "https://github.com/Sumitkc74/Mealmate.ai",
    shot: "images/mealmate-home.jpg", shotAlt: "MealMate.ai home screen",
    homeShot: "images/mealmate-home.jpg", homeShotW: 960, homeShotH: 540,
    homeShotAlt: "MealMate.ai home page: plan meals from your pantry, with recipe, planner, pantry, grocery, and nutrition sections" },
  drive: { metrics: "1,170 English/Nepali practice questions (live count, Dec 29, 2026), 29 schools, 1,292 backend test methods; booking locks are designed to prevent double-booking, with a true parallel-process concurrency test still pending. Practice mode, simulated payments.", demo: "https://learn-to-drive.sumitkc74.com.np", caseStudy: "learn-to-drive-case-study.html",
    github: "https://github.com/Sumitkc74/learn_to_drive",
    shot: "images/learn-to-drive-home.jpg", shotAlt: "Learn to Drive home screen with practice questions",
    homeShot: "images/learn-to-drive-home.jpg", homeShotW: 960, homeShotH: 499,
    homeShotAlt: "Learn to Drive home page: licence exam practice, school directory, and lesson booking entry points" },
  ecovate: { metrics: "Hackathon team project with a deployed demo; completed reuse projects are photo-verified against a server-issued challenge code before points. No independent real-world validation yet.", demo: "https://ecovate.sumitkc74.com.np",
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
