// FAQ-only portfolio robot chat. Answers are matched locally in the browser
// from public portfolio facts — no network calls, no API keys.
(() => {
  const robot = document.getElementById('pixelRobot');
  const chat = document.getElementById('portfolioChat');
  const form = document.getElementById('portfolioChatForm');
  const input = document.getElementById('portfolioChatInput');
  const log = document.getElementById('portfolioChatLog');
  const launcher = document.getElementById('portfolioChatLauncher');
  if (!chat || !form || !input || !log || !launcher) return;

  const topics = [
    [/parallax|nepali|benchmark/i,
      'Parallax-Eval compares model safety responses to equivalent English and Nepali prompts, built with Flutter and FastAPI. Its frozen benchmark protocol covers 80 prompts (40 English/Nepali pairs); no model results are published yet.'],
    [/meal\s?mate|pantry|recipe/i,
      'MealMate.ai is a team meal-planning app with pantry, planner, and grocery tools. Sumit built the RAG service, API connections, React pantry interface, and assistant integration. It has 850+ client and server tests.'],
    [/learn to drive|driving|lesson/i,
      'Learn to Drive is a solo Laravel and Flutter platform for driving-exam practice, school enrollment, and lesson booking, with English and Nepali content. The live demo runs in practice mode with simulated payments.'],
    [/carepolicy|coverage|medicare/i,
      'CarePolicyGuard checks records against Medicare coverage rules using deterministic rules and verification agents, deferring ambiguous decisions for human review. On 84 author-written synthetic cases it decided 56–58 correctly with zero false approvals — synthetic scope, not clinical or held-out validation.'],
    [/ecovate|recycle|reuse|sustainab/i,
      'EcoVate is a team hackathon project: photograph packaging and coordinated AI agents identify the material and suggest feasible DIY reuse projects. Completed projects are verified from a photo showing a server-issued challenge code before points are awarded. Sumit built the multi-agent coordination layer.'],
    [/linguo|language|flashcard/i,
      'LinguoAI is a team mobile app for language learning. Sumit built the Gemma/Ollama AI integration generating word, alphabet, and speaking cards with translations.'],
    [/spam|classifier|svm/i,
      'The AI-Powered Spam Detection project compared six classifiers; Linear SVM performed best at 98.2% accuracy. Sumit did the best-model analysis and GridSearchCV fine-tuning (5-fold, F1-scored) for higher spam recall.'],
    [/multi.factor|mfa|duo|otp|two.factor/i,
      'The Multi-Factor Auth System is a team mobile app with bcrypt password login and Duo Security SMS passcode verification, backed by Flask and MongoDB. Sumit built the Expo client, registration, and Duo provisioning and OTP flow.'],
    [/certif|credential|microsoft|azure|fabric|sql ai/i,
      'Sumit holds five Microsoft certifications: SQL AI Developer Associate, Fabric Data Engineer Associate, Azure Administrator Associate, Azure AI Fundamentals, and Azure Data Fundamentals. Verify links are in the Certifications section.'],
    [/available|availability|relocat|seattle|start|when/i,
      'Sumit is based in Seattle, open to remote roles and relocation, and available from January 4, 2027.'],
    [/contact|email|linkedin|github|reach/i,
      'You can reach Sumit at sumitkc74@gmail.com, on LinkedIn (linkedin.com/in/sumitkc74), or GitHub (github.com/Sumitkc74). The contact form is in the Contact section below.'],
    [/resume|résumé|cv/i,
      'Sumit’s résumé is linked from the hero and the Résumé section of this page.'],
    [/ship|work|experience|payment|aws|teach|ta\b|job/i,
      'Sumit shipped 15+ client platforms at Aankhijhyal Technologies, integrated payment and booking APIs, and helped cut page load times by about 40% across five or more sites. As a Cloud Systems TA at City University of Seattle he supports AWS lab environments across 6–7 courses per quarter.'],
    [/project/i,
      'Featured projects: Learn to Drive, Parallax-Eval, CarePolicyGuard, MealMate.ai, and EcoVate — plus LinguoAI, Spam Detection, and Multi-Factor Auth under More Projects. Ask me about any of them.'],
    [/skill|stack|language|tech/i,
      'Sumit works across full-stack web (React, Node.js, Laravel), Python and FastAPI, Flutter mobile, AWS and Azure cloud, and applied AI including RAG and multi-agent systems. The Skills section has the full list.'],
    [/education|degree|master|university|study/i,
      'Sumit is completing an M.S. in Computer Science at City University of Seattle (graduating December 2026), after a bachelor’s at Informatics College Pokhara.'],
    [/quest|game|play/i,
      'Portfolio Quest is a small explorable game version of this portfolio — use the Play Portfolio Quest button in the hero.'],
    [/hello|hi\b|hey/i,
      'Hello! Ask me about Sumit’s projects, experience, certifications, or availability.']
  ];
  const scopeReply = 'I can answer questions about Sumit’s public portfolio — try asking about a project (Learn to Drive, Parallax-Eval, CarePolicyGuard, MealMate.ai, EcoVate), his experience, certifications, or availability.';

  const topicButtons = [...chat.querySelectorAll('.chat-topics button')];
  let opener = launcher;
  if (robot) {
    robot.setAttribute('aria-label', 'Ask the portfolio robot');
    robot.setAttribute('aria-haspopup', 'dialog');
    robot.setAttribute('aria-controls', chat.id);
  }
  for (const button of [robot, launcher]) {
    if (!button) continue;
    button.addEventListener('click', () => {
      if (chat.open) return;
      opener = button;
      const speech = document.getElementById('robotSpeech');
      if (speech) speech.hidden = true;
      chat.showModal();
      input.focus();
    });
  }
  document.getElementById('portfolioChatClose').addEventListener('click', () => chat.close());
  chat.querySelectorAll('a').forEach(link => link.addEventListener('click', () => chat.close()));
  chat.addEventListener('close', () => opener.focus({ preventScroll: true }));

  function addMessage(author, message) {
    const line = document.createElement('p');
    line.textContent = author + ': ' + message;
    log.append(line);
    log.scrollTop = log.scrollHeight;
  }
  function ask(question) {
    const q = question.trim().slice(0, 400);
    if (!q) return;
    addMessage('You', q);
    const answer = topics.find(([pattern]) => pattern.test(q))?.[1] || scopeReply;
    addMessage('Robot', answer);
  }
  topicButtons.forEach(button => button.addEventListener('click', () => ask(button.textContent)));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const question = input.value;
    input.value = '';
    ask(question);
  });
})();
