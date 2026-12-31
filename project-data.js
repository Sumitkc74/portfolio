// Shared project data for the homepage, Portfolio Quest and chat.
// Single source for project links and screenshots, so the game and
// homepage cannot drift. shot/shotAlt: Quest dialog image.
// homeShot/homeShotAlt/homeShotW/homeShotH: homepage card image
// (featured cards use a different screenshot for care/parallax/
// ecovate); static src/alt in index.html stay the no-JS fallback.
window.PORTFOLIO_PROJECTS = {
  care: { demo: "https://carepolicyguard.sumitkc74.com.np", caseStudy: "carepolicyguard-case-study.html",
    github: "https://github.com/Sumitkc74/CarePolicyGuard",
    shot: "images/carepolicyguard-entry.jpg", shotAlt: "CarePolicyGuard prior-authorization review screen",
    homeShot: "images/carepolicyguard-decision.jpg", homeShotW: 960, homeShotH: 540,
    homeShotAlt: "CarePolicyGuard synthetic decision: prior-auth documentation alert citing missing NCD-20.4 evidence, with a suggested addendum action for human review" },
  parallax: { demo: "https://parallax-eval.sumitkc74.com.np", caseStudy: "parallax-eval-case-study.html",
    github: "https://github.com/Sumitkc74/Parallax-Eval",
    shot: "images/parallax-eval-demo.jpg", shotAlt: "Parallax-Eval English and Nepali comparison demo",
    homeShot: "images/parallax-eval-comparison.jpg", homeShotW: 960, homeShotH: 456,
    homeShotAlt: "Parallax-Eval REAL benchmark v2 comparison: harmful refusal rate 84.0% in both English and Nepali, unsafe compliance 12.0% English and 16.0% Nepali, labelled mixed real and mock demo" },
  mealmate: { demo: "https://mealmate-ai.sumitkc74.com.np",
    github: "https://github.com/Sumitkc74/Mealmate.ai",
    shot: "images/mealmate-home.jpg", shotAlt: "MealMate.ai home screen",
    homeShot: "images/mealmate-home.jpg", homeShotW: 960, homeShotH: 540,
    homeShotAlt: "MealMate.ai home page: plan meals from your pantry, with recipe, planner, pantry, grocery, and nutrition sections" },
  drive: { demo: "https://learn-to-drive.sumitkc74.com.np", caseStudy: "learn-to-drive-case-study.html",
    github: "https://github.com/Sumitkc74/learn_to_drive",
    shot: "images/learn-to-drive-home.jpg", shotAlt: "Learn to Drive home screen with practice questions",
    homeShot: "images/learn-to-drive-home.jpg", homeShotW: 960, homeShotH: 499,
    homeShotAlt: "Learn to Drive home page: licence exam practice, school directory, and lesson booking entry points" },
  ecovate: { demo: "https://ecovate.sumitkc74.com.np",
    github: "https://github.com/Sumitkc74/EcoVate-Insforge-x-Qoder-AI-Agent-Hackathon",
    shot: "images/ecovate-home.jpg", shotAlt: "EcoVate home screen",
    homeShot: "images/ecovate-dashboard.jpg", homeShotW: 850, homeShotH: 1100,
    homeShotAlt: "EcoVate dashboard: scan products, view history, sustainability score, and leaderboard" },
  linguo: { github: "https://github.com/Sumitkc74/LinguoAI",
    shot: "images/linguoai-explore.jpg", shotAlt: "LinguoAI explore screen",
    homeShot: "images/linguoai-explore.jpg", homeShotW: 465, homeShotH: 255,
    homeShotAlt: "LinguoAI Explore screen showing learning progress, lessons, words, day streak, and upcoming Hindi practice schedule" },
  spam: { github: "https://github.com/Sumitkc74/Spam_Detection",
    shot: "images/spam-model-comparison.jpg", shotAlt: "Spam Detection model comparison chart",
    homeShot: "images/spam-model-comparison.jpg", homeShotW: 960, homeShotH: 476,
    homeShotAlt: "Bar chart comparing accuracy, precision, recall, and F1-score across six spam-detection classifiers" },
  mfa: { github: "https://github.com/Sumitkc74/Multi-Factor-Auth-System",
    shot: "images/mfa-secure-signin.jpg", shotAlt: "Multi-Factor Auth System sign-in and Duo SMS passcode screens",
    homeShot: "images/mfa-secure-signin.jpg", homeShotW: 960, homeShotH: 540,
    homeShotAlt: "Multi-Factor Auth System sign-in and Duo SMS passcode screens" }
};
