// FAQ-only portfolio robot chat. Answers are matched locally in the browser
// from public portfolio facts — no network calls, no API keys.
(() => {
  const robot = document.getElementById('pixelRobot');
  const chat = document.getElementById('portfolioChat');
  const form = document.getElementById('portfolioChatForm');
  const input = document.getElementById('portfolioChatInput');
  const log = document.getElementById('portfolioChatLog');
  if (!robot || !chat || !form || !input || !log) return;

  const availabilityPhrase = new Date() >= new Date(2027, 0, 4) ? 'available now' : 'available from January 4, 2027';
  const topics = [
    [/parallax|paralax|nepali|benchmark/i,
      'Parallax-Eval is a Flutter/FastAPI platform comparing English/Nepali model safety with Judge/Critic/Arbiter evaluation and statistical analysis, plus optional lexical policy lookup (off by default) to investigate safety differences across languages. Benchmark v2 (200 prompts comprising 100 English–Nepali pairs, GLM judge): baseline harmful refusal 84% in both languages, unsafe compliance 12% English / 16% Nepali; with defences, harmful refusal rose to 100% English / 98% Nepali.'],
    [/mealmate|pantry|recipe/i,
      'MealMate.ai is a team meal-planning app with pantry, planner, and grocery tools. Sumit built the RAG service, API connections, React pantry interface, and assistant integration. It recorded zero allergen violations across six assistant test scenarios, and its recommender ranked the expected recipe in the top five on every leave-one-out test across 64 recipes.'],
    [/learntodrive|learndrive|learn2drive|driving|lesson/i,
      'Learn to Drive is a solo driving-school platform for Nepal: 29 schools in the demo directory, enrollment, lesson booking, and waitlists with 24-hour seat offers, plus English/Nepali timed mock exams with a Gemini tutor. The live demo runs in practice mode with simulated payments.'],
    [/carepolicyguard|careguardpolicy|carepolicy|careguard|policyguard|guardpolicy|coverage|medicare/i,
      'CarePolicyGuard checks records against Medicare coverage rules using deterministic rules and verification agents, deferring ambiguous decisions for human review. On 84 author-written synthetic cases (v140) it made 59 correct decisions, referred 25 for human review, with zero false approvals or denials — synthetic scope, not clinical or held-out validation.'],
    [/ecovate|recycle|reuse|sustainab/i,
      'EcoVate is a team hackathon project: photograph packaging and coordinated AI agents identify the material and suggest feasible DIY reuse projects. Completed projects are verified from a photo showing a server-issued challenge code before points are awarded. Sumit built the multi-agent coordination layer.'],
    [/linguo|flashcard/i,
      'LinguoAI is a team mobile app for language learning. Sumit built the Gemma/Ollama AI integration generating word, alphabet, and speaking cards with translations.'],
    [/spam|classifier|svm/i,
      'The AI-Powered Spam Detection project compared six classifiers; Linear SVM performed best at 98.2% accuracy on an 80/20 held-out test split (random_state=42) of the spam.csv SMS dataset (5,572 messages; 5,169 after deduplication). Sumit did the best-model analysis and GridSearchCV fine-tuning (5-fold, F1-scored) for higher spam recall.'],
    [/multifactor|mfa|duo|otp|twofactor|2fa/i,
      'The Multi-Factor Auth System is a team mobile app with bcrypt password login and Duo Security SMS passcode verification, backed by Flask and MongoDB. Sumit built the Expo client, registration, and Duo provisioning and OTP flow.'],
    [/certif|credential|microsoft|azure|fabric|sql ai/i,
      'Sumit holds five Microsoft certifications: SQL AI Developer Associate, Fabric Data Engineer Associate, Azure Administrator Associate, Azure AI Fundamentals, and Azure Data Fundamentals. Verify links are in the Certifications section.'],
    [/available|availability|relocat|seattle|start|when/i,
      'Sumit is based in Seattle, open to remote roles and relocation, and ' + availabilityPhrase + '.'],
    [/contact|email|linkedin|github|reach/i,
      'You can reach Sumit at sumitkc74@gmail.com, on LinkedIn (linkedin.com/in/sumitkc74), or GitHub (github.com/Sumitkc74). The contact form is in the Contact section below.'],
    [/resume|résumé|cv/i,
      'Sumit’s résumé is linked from the hero and the Résumé section of this page.'],
    [/ship|work|experience|payment|aws|teach|ta\b|job/i,
      'Sumit shipped 15+ client platforms at Aankhijhyal Technologies, integrated payment and booking APIs, and helped cut page load times by about 40% across five or more sites. As a Cloud Systems TA at City University of Seattle he supports AWS lab environments across 6–7 courses per quarter.'],
    [/project/i,
      'Featured projects: Learn to Drive and CarePolicyGuard, then Parallax-Eval, MealMate.ai, and EcoVate in the project carousel — plus LinguoAI, Spam Detection, and Multi-Factor Auth under More Projects. Ask me about any of them.'],
    [/skill|stack|language|tech/i,
      'Sumit works across full-stack web (React, Node.js, Laravel), Python and FastAPI, Flutter mobile, AWS and Azure cloud, and applied AI including RAG and multi-agent systems. The Skills section has the full list.'],
    [/education|degree|master|university|study/i,
      'Sumit completed an M.S. in Computer Science at City University of Seattle (December 2026), after a bachelor’s at Informatics College Pokhara.'],
    [/quest|game|play/i,
      'Portfolio Quest is a small explorable game version of this portfolio — use the Play Portfolio Quest button in the hero.'],
    [/hello|hi\b|hey/i,
      'Hello! Ask me about Sumit’s projects, experience, certifications, or availability.']
  ];
  const scopeReply = 'I can answer questions about Sumit’s public portfolio — try asking about a project (Learn to Drive, Parallax-Eval, CarePolicyGuard, MealMate.ai, EcoVate), his experience, certifications, or availability.';
  const scopeRepeatReply = 'Still outside what I know — try a project name like Parallax-Eval or MealMate.ai, or ask about his experience, certifications, or availability.';
  // Brief follow-up per topic above, given instead of repeating the main
  // answer verbatim when the same topic is asked again in this chat.
  const followUps = [
    'Same one — Parallax-Eval. One more detail: the frozen protocol runs at temperature 0 with the critic always on. Its card is first in the project carousel below.',
    'Same one — MealMate.ai. Guests can try the non-AI features locally in the browser; the AI features need sign-in. Its card is in the project carousel below.',
    'Same one — Learn to Drive. It has a bilingual question bank (English and Nepali) plus mock exams, and the demo runs in practice mode. Its card is in Featured projects below.',
    'Same one — CarePolicyGuard. Ambiguous cases are deferred for human review rather than guessed. Its card is in Featured projects below, with a GitHub link.',
    'Same one — EcoVate. Verified completed projects earn points on its leaderboard. Its card is in the project carousel below, with a live demo link.',
    'Same one — LinguoAI. Its card is under More Projects below, with a GitHub link.',
    'Same one — Spam Detection. The tuned model traded a little accuracy for higher spam recall. Its card is under More Projects below.',
    'Same one — the Multi-Factor Auth System. Its card is under More Projects below, with a GitHub link.',
    'Same certifications — each one has a Verify link in the Certifications section below.',
    'Same answer — he completed his M.S. in December 2026 and is ' + availabilityPhrase + ', remote or relocated.',
    'Same contact details — email is fastest: sumitkc74@gmail.com. The form is in the Contact section below.',
    'Same résumé — it is linked from the hero at the top and the Résumé section below.',
    'Same experience — before the TA role he was a software engineer at Aankhijhyal Technologies. The Experience section below has the timeline.',
    'Same project list — Learn to Drive and CarePolicyGuard are featured first; ask about any project by name for more.',
    'Same skills — the Skills section below lists the full stack by area.',
    'Same education — M.S. in Computer Science at City University of Seattle, December 2026.',
    'Same game — Portfolio Quest is linked from the hero; there are 15 places to visit in it.',
    'Still here — ask me about a project, his experience, certifications, or availability.'
  ];
  const repeatAgainReplies = [
    'Same topic again — that is all I have on it here. Try asking about another project, his experience, or certifications.',
    'Still the same one — the sections below have the full detail, or ask me about something else.'
  ];

  // Stable key per topic above, used to remember which topics have
  // already been answered this session so their suggestions never return.
  const topicKeys = [
    'parallax', 'mealmate', 'learn-to-drive', 'carepolicyguard', 'ecovate',
    'linguoai', 'spam', 'mfa', 'certifications', 'availability', 'contact',
    'resume', 'experience', 'projects', 'skills', 'education', 'quest',
    'greeting'
  ];
  const askedStorageKey = 'portfolioChatAskedTopics';
  const askedTopics = new Set();
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(askedStorageKey) || '[]');
    if (Array.isArray(saved)) {
      saved.forEach(key => { if (topicKeys.includes(key)) askedTopics.add(key); });
    }
  } catch { /* storage unavailable (sandboxed preview): in-memory only */ }
  function saveAskedTopics() {
    try {
      window.sessionStorage.setItem(askedStorageKey, JSON.stringify([...askedTopics]));
    } catch { /* in-memory set still applies for this page */ }
  }
  // Match against the raw question and a compact form with spaces and
  // punctuation removed, so "meal mate", "Eco Vate", "Parallax-Eval",
  // "learn drive", and transposed names like "careguardpolicy" all hit.
  // Project names also match fuzzily (edit distance), so near-misspellings
  // like "lingoAI", "ecovte", or "carepolcyguard" still hit, while
  // gibberish stays below the distance threshold and gets the scope reply.
  const projectAliases = [
    ['parallaxeval', 'parallax'],
    ['mealmateai', 'mealmate'],
    ['learntodrive', 'learndrive'],
    ['carepolicyguard', 'careguardpolicy', 'policyguard'],
    ['ecovate'],
    ['linguoai', 'linguo'],
    ['spamdetection', 'spam'],
    ['multifactorauth', 'multifactor', 'mfa']
  ];
  // Damerau-Levenshtein (optimal string alignment): a swapped pair of
  // letters counts as one edit, like a single typo usually is.
  function editDistance(a, b) {
    const rows = a.length + 1;
    const cols = b.length + 1;
    const dist = Array.from({ length: rows }, (_, i) =>
      Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i < rows; i++) {
      for (let j = 1; j < cols; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dist[i][j] = Math.min(
          dist[i - 1][j] + 1,
          dist[i][j - 1] + 1,
          dist[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          dist[i][j] = Math.min(dist[i][j], dist[i - 2][j - 2] + 1);
        }
      }
    }
    return dist[a.length][b.length];
  }
  function fuzzyProjectKey(question) {
    const words = question.toLowerCase().match(/[a-z0-9]+/g) || [];
    // Single words plus 2- and 3-word joins, so "lingo ai" and
    // "care policy guard" compare against the compact project names.
    const candidates = new Set();
    for (let i = 0; i < words.length; i++) {
      let joined = '';
      for (let j = i; j < Math.min(i + 3, words.length); j++) {
        joined += words[j];
        if (joined.length >= 4) candidates.add(joined);
      }
    }
    let best = null;
    projectAliases.forEach((aliases, index) => {
      aliases.forEach(alias => {
        // Short names stay exact-only ("spam", "mfa" already match by
        // regex); longer names allow more typos.
        const maxDistance = alias.length >= 10 ? 3 : alias.length >= 7 ? 2 : alias.length >= 5 ? 1 : 0;
        if (!maxDistance) return;
        candidates.forEach(candidate => {
          if (Math.abs(candidate.length - alias.length) > maxDistance) return;
          const distance = editDistance(candidate, alias);
          if (distance > maxDistance) return;
          if (!best || distance < best.distance ||
              (distance === best.distance && alias.length > best.aliasLength)) {
            best = { key: topicKeys[index], distance, aliasLength: alias.length };
          } else if (distance === best.distance && alias.length === best.aliasLength &&
                     best.key !== topicKeys[index]) {
            best.ambiguous = true;
          }
        });
      });
    });
    return best && !best.ambiguous ? best.key : null;
  }
  // Short aliases only count in a short query ("eval?", "what is eval"),
  // or in context when that topic was just answered ("eval details
  // please, tell me more" right after Parallax-Eval) — never buried in a
  // longer unrelated question. Value: [topic key, max words when short].
  const shortAliases = {
    eval: ['parallax', 4],
    evaluation: ['parallax', 3],
    mate: ['mealmate', 3],
    drive: ['learn-to-drive', 3],
    guard: ['carepolicyguard', 3],
    eco: ['ecovate', 3],
    lingo: ['linguoai', 3],
    auth: ['mfa', 3]
  };
  let lastTopicKey = null;
  function shortAliasKey(question, useContext) {
    const words = question.toLowerCase().match(/[a-z0-9]+/g) || [];
    for (const word of words) {
      const alias = shortAliases[word];
      if (!alias) continue;
      if (words.length <= alias[1]) return alias[0];
      if (useContext && lastTopicKey === alias[0]) return alias[0];
    }
    return null;
  }
  function topicKeyFor(question, useContext = false) {
    const compact = question.toLowerCase().replace(/[^a-z0-9]/g, '');
    // Project topics first (exact, then fuzzy) so a misspelled project
    // name in "... project?" does not fall through to the generic
    // projects answer.
    for (let i = 0; i < projectAliases.length; i++) {
      if (topics[i][0].test(question) || topics[i][0].test(compact)) return topicKeys[i];
    }
    const fuzzy = fuzzyProjectKey(question);
    if (fuzzy) return fuzzy;
    const shortAlias = shortAliasKey(question, useContext);
    if (shortAlias) return shortAlias;
    for (let i = projectAliases.length; i < topics.length; i++) {
      if (topics[i][0].test(question) || topics[i][0].test(compact)) return topicKeys[i];
    }
    return null;
  }

  const topicsRow = chat.querySelector('.chat-topics');
  // Extra suggestions rotated in as earlier ones are answered. Three show
  // initially; after the first message only one shows at a time, rotating
  // to the next unasked question, so the log keeps the reading space.
  // Entries
  // whose topic was already answered (clicked or typed) are dropped, so
  // e.g. teaching experience never follows the shipped/experience answer.
  const suggestionPool = [
    'When is Sumit available?',
    'What is Learn to Drive?',
    'What is CarePolicyGuard?',
    'What certifications does Sumit hold?',
    'What is EcoVate?',
    'What is Sumit’s teaching experience?',
    'What is LinguoAI?',
    'Is Sumit open to relocation?',
    'What is the Spam Detection project?',
    'What is the Multi-Factor Auth System?'
  ];
  const sendButton = form.querySelector('button[type="submit"]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let opener = robot;
  let busy = false;
  let greeted = false;
  robot.setAttribute('aria-label', 'Ask the portfolio robot');
  robot.setAttribute('aria-haspopup', 'dialog');
  robot.setAttribute('aria-controls', chat.id);

  // The robot's own face, reused as its chat avatar.
  function robotAvatar() {
    const wrap = document.createElement('span');
    wrap.className = 'chat-avatar';
    wrap.setAttribute('aria-hidden', 'true');
    const svg = robot.querySelector('svg');
    if (svg) wrap.append(svg.cloneNode(true));
    return wrap;
  }
  const headerAvatar = document.getElementById('portfolioChatAvatar');
  if (headerAvatar) headerAvatar.replaceWith(robotAvatar());

  // Place the compact speech bubble to the LEFT of the robot so the robot
  // stays fully visible, tail pointing right at it. On narrow screens with
  // no room on the left, fall back to below (or above) the robot instead of
  // covering it.
  function positionChat() {
    if (!chat.open) return;
    const rect = robot.getBoundingClientRect();
    const width = chat.offsetWidth;
    const height = chat.offsetHeight;
    const margin = 8;
    const gap = 14; // room for the tail between bubble and robot
    const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(max, min));
    chat.classList.remove('tail-top', 'tail-bottom');
    let left;
    let top;
    if (rect.left - width - gap >= margin) {
      // Preferred: left of the robot, vertically centred on it.
      left = rect.left - width - gap;
      top = clamp(rect.top + rect.height / 2 - height / 2, margin, window.innerHeight - height - margin);
      const tailY = clamp(rect.top + rect.height / 2 - top, 28, height - 28);
      chat.style.setProperty('--tail-y', tailY + 'px');
    } else {
      // Mobile fallback: below the robot if it fits, otherwise above it.
      left = clamp(rect.left + rect.width / 2 - width / 2, margin, window.innerWidth - width - margin);
      if (rect.bottom + gap + height <= window.innerHeight - margin ||
          window.innerHeight - rect.bottom >= rect.top) {
        top = clamp(rect.bottom + gap, margin, window.innerHeight - height - margin);
        chat.classList.add('tail-top');
      } else {
        top = clamp(rect.top - height - gap, margin, window.innerHeight - height - margin);
        chat.classList.add('tail-bottom');
      }
      const tailX = clamp(rect.left + rect.width / 2 - left, 28, width - 28);
      chat.style.setProperty('--tail-x', tailX + 'px');
    }
    chat.style.left = left + 'px';
    chat.style.top = top + 'px';
    chat.style.right = 'auto';
  }

  // The robot's hide button (robotRemove) lives outside the dialog, so a
  // modal dialog would make it inert. While the chat is open, move the
  // actual button inside the dialog (top layer, still position:fixed at
  // the robot's top-right) so it stays visible and clickable; move it
  // back home when the chat closes.
  const robotRemove = document.getElementById('robotRemove');
  const robotRemoveHome = robotRemove ? robotRemove.parentNode : null;
  const robotRemoveNext = robotRemove ? robotRemove.nextSibling : null;
  function positionRobotRemove() {
    if (!robotRemove || robotRemove.hidden) return;
    const rect = robot.getBoundingClientRect();
    robotRemove.style.left = Math.max(8, Math.min(rect.right - 16, window.innerWidth - 36)) + 'px';
    robotRemove.style.top = Math.max(68, Math.min(rect.top - 12, window.innerHeight - 36)) + 'px';
  }
  function showRobotRemoveInChat() {
    if (!robotRemove) return;
    chat.append(robotRemove);
    robotRemove.hidden = false;
    positionRobotRemove();
  }
  function restoreRobotRemove() {
    if (!robotRemove || !robotRemoveHome) return;
    robotRemoveHome.insertBefore(robotRemove, robotRemoveNext);
    robotRemove.hidden = true;
  }
  if (robotRemove) {
    // main.js's own handler hides the robot and shows the restore button;
    // this one just closes the conversation too.
    robotRemove.addEventListener('click', () => {
      if (chat.open) chat.close();
    });
  }

  function openChat() {
    if (chat.open) return;
    opener = robot;
    const speech = document.getElementById('robotSpeech');
    if (speech) speech.hidden = true;
    chat.showModal();
    showRobotRemoveInChat();
    positionChat();
    if (!greeted) {
      greeted = true;
      addMessage('robot', 'Hi! I’m Sumit’s robot. Ask me about his projects, experience, certifications, or availability.');
      positionChat();
    }
    input.focus();
  }
  // Exposed for main.js lazy loader: first robot click loads this file,
  // then calls openChat() so that same click still opens the chat.
  window.openPortfolioChat = openChat;
  robot.addEventListener('click', event => {
    // main.js synthetically clicks the robot for its load greeting/restore
    // wave; only a real visitor click should open the chat.
    if (!event.isTrusted) return;
    openChat();
  });
  window.addEventListener('resize', () => {
    positionChat();
    positionRobotRemove();
  });
  document.getElementById('portfolioChatClose').addEventListener('click', () => chat.close());
  // Click/tap anywhere outside the chat (the dialog backdrop) closes it.
  // Backdrop clicks land on the dialog element itself; clicks inside land
  // on its children. The robot's hide button is moved inside the dialog
  // but sits outside the bubble, so it is excluded here and keeps its own
  // handler. Require the press to start outside too, so selecting text
  // inside and releasing outside does not close the chat.
  let pressStartedOutside = false;
  function isOutsideChat(event) {
    if (robotRemove && robotRemove.contains(event.target)) return false;
    const rect = chat.getBoundingClientRect();
    const tail = 14; // speech-bubble tail pokes just past the box
    return event.clientX < rect.left - tail || event.clientX > rect.right + tail ||
      event.clientY < rect.top - tail || event.clientY > rect.bottom + tail;
  }
  chat.addEventListener('pointerdown', event => {
    pressStartedOutside = isOutsideChat(event);
  });
  chat.addEventListener('click', event => {
    if (pressStartedOutside && isOutsideChat(event)) chat.close();
    pressStartedOutside = false;
  });
  chat.querySelectorAll('a').forEach(link => link.addEventListener('click', () => chat.close()));
  chat.addEventListener('close', () => {
    restoreRobotRemove();
    // If the robot itself was hidden via its close button, focus the
    // bring-back button instead of the hidden robot.
    const restore = document.getElementById('robotRestore');
    const target = robot.hidden && restore && !restore.hidden ? restore : opener;
    target.focus({ preventScroll: true });
  });

  function addMessage(who, message) {
    const row = document.createElement('div');
    row.className = 'chat-msg ' + (who === 'robot' ? 'is-robot' : 'is-user');
    if (who === 'robot') row.append(robotAvatar());
    const body = document.createElement('div');
    body.className = 'chat-msg-body';
    const name = document.createElement('span');
    name.className = 'chat-msg-name';
    name.textContent = who === 'robot' ? 'Robot' : 'You';
    const bubble = document.createElement('p');
    bubble.className = 'chat-bubble';
    bubble.textContent = message;
    body.append(name, bubble);
    row.append(body);
    log.append(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  function showTyping() {
    const row = document.createElement('div');
    row.className = 'chat-msg is-robot chat-typing';
    row.append(robotAvatar());
    const body = document.createElement('div');
    body.className = 'chat-msg-body';
    const name = document.createElement('span');
    name.className = 'chat-msg-name';
    name.textContent = 'Robot';
    const bubble = document.createElement('p');
    bubble.className = 'chat-bubble';
    bubble.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement('span');
      dot.className = 'dot';
      bubble.append(dot);
    }
    const status = document.createElement('span');
    status.className = 'sr-only';
    status.textContent = 'Robot is thinking…';
    body.append(name, bubble, status);
    row.append(body);
    log.append(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  // Three suggestions show before the first message; afterwards only one
  // rotating suggestion, so the conversation stays readable.
  let suggestionLimit = 3;
  // Drop every suggestion whose topic has been answered (or duplicates a
  // topic), then show up to the current limit from the remaining queue
  // (visible ones first, then the pool); the rest stay queued in order.
  function refreshSuggestions() {
    if (!topicsRow) return;
    const queue = [...topicsRow.querySelectorAll('button')]
      .map(button => button.textContent)
      .concat(suggestionPool.splice(0));
    const seenTopics = new Set();
    const unasked = queue.filter(text => {
      const key = topicKeyFor(text);
      if (key && (askedTopics.has(key) || seenTopics.has(key))) return false;
      if (key) seenTopics.add(key);
      return true;
    });
    const visible = unasked.slice(0, suggestionLimit);
    suggestionPool.push(...unasked.slice(suggestionLimit));
    topicsRow.replaceChildren(...visible.map(text => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      return button;
    }));
    topicsRow.hidden = !visible.length;
    positionChat();
  }

  // How many times each topic has been answered in this chat (this page),
  // so a repeat gets a brief follow-up instead of the identical answer.
  const answerCounts = new Map();
  let scopeCount = 0;

  // Demo/case-study/GitHub links come from shared project-data.js, so
  // robot answers cannot drift from homepage cards or Quest dialogs.
  function projectLinks(key) {
    const map = { parallax: 'parallax', mealmate: 'mealmate', 'learn-to-drive': 'drive',
      carepolicyguard: 'care', ecovate: 'ecovate', linguoai: 'linguo', spam: 'spam', mfa: 'mfa' };
    const pr = (window.PORTFOLIO_PROJECTS || {})[map[key]];
    if (!pr) return '';
    const parts = [];
    if (pr.demo) parts.push('Live demo: ' + pr.demo);
    if (pr.caseStudy) parts.push('Case study: ' + pr.caseStudy);
    if (pr.github) parts.push('GitHub: ' + pr.github);
    return parts.length ? ' ' + parts.join(' · ') : '';
  }
  function ask(question) {
    const q = question.trim().slice(0, 400);
    if (!q || busy) return;
    const key = topicKeyFor(q, true);
    if (key && !askedTopics.has(key)) {
      askedTopics.add(key);
      saveAskedTopics();
    }
    // Typed questions remove their matching suggestion too, not just
    // clicked ones; refresh also purges same-topic pool entries. From
    // the first message on, only one suggestion shows at a time.
    suggestionLimit = 1;
    refreshSuggestions();
    busy = true;
    if (sendButton) sendButton.disabled = true;
    topicsRow.querySelectorAll('button').forEach(button => { button.disabled = true; });
    addMessage('user', q);
    positionChat();
    let answer;
    if (key) {
      const index = topicKeys.indexOf(key);
      const seen = answerCounts.get(key) || 0;
      answerCounts.set(key, seen + 1);
      answer = seen === 0 ? topics[index][1] + projectLinks(key)
        : seen === 1 ? followUps[index]
        : repeatAgainReplies[(seen - 2) % repeatAgainReplies.length];
    } else {
      answer = scopeCount === 0 ? scopeReply : scopeRepeatReply;
      scopeCount++;
    }
    lastTopicKey = key;
    const typing = showTyping();
    window.setTimeout(() => {
      typing.remove();
      addMessage('robot', answer);
      positionChat();
      busy = false;
      if (sendButton) sendButton.disabled = false;
      topicsRow.querySelectorAll('button').forEach(button => { button.disabled = false; });
      if (chat.open) input.focus();
    }, reducedMotion.matches ? 150 : 750);
  }
  // Choosing a suggestion answers it; ask() marks the topic asked and
  // refreshSuggestions() rotates in the next unasked one — one at a time
  // after the first message — until the pool is exhausted and the row
  // is hidden.
  topicsRow.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || busy) return;
    ask(button.textContent);
  });
  // Apply topics asked earlier this session (e.g. before a page reload)
  // so their suggestions do not come back.
  refreshSuggestions();
  function sendQuestion() {
    const question = input.value;
    input.value = '';
    ask(question);
  }
  // Do not rely solely on form submission: sandboxed preview iframes can
  // block submit events entirely, leaving Send/Enter apparently dead.
  if (sendButton) {
    sendButton.addEventListener('click', event => {
      event.preventDefault();
      sendQuestion();
    });
  }
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    sendQuestion();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    sendQuestion();
  });
})();
