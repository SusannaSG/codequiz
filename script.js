"use strict";

/* ---------- Question bank ---------- */
const QUESTIONS = [
  {
    q: "Which keyword is used to define a function in Python?",
    options: ["function", "def", "func", "lambda"],
    answer: "def",
    explain: "Python functions are defined with the def keyword, e.g. def greet():"
  },
  {
    q: "What does len(\"Django\") return?",
    options: ["5", "6", "7", "It raises an error"],
    answer: "6",
    explain: "\"Django\" has six characters: D-j-a-n-g-o."
  },
  {
    q: "Which command creates a new Django project?",
    options: [
      "django-admin startproject mysite",
      "python new project mysite",
      "django create mysite",
      "pip install mysite"
    ],
    answer: "django-admin startproject mysite",
    explain: "django-admin startproject <name> generates the project skeleton."
  },
  {
    q: "Which HTTP method is normally used to create a new resource in a REST API?",
    options: ["GET", "DELETE", "POST", "HEAD"],
    answer: "POST",
    explain: "POST creates a resource, GET reads, PUT/PATCH update, DELETE removes."
  },
  {
    q: "Which Scikit-learn function splits data into training and test sets?",
    options: ["split_data()", "train_test_split()", "cross_split()", "fit_split()"],
    answer: "train_test_split()",
    explain: "from sklearn.model_selection import train_test_split"
  },
  {
    q: "Which JavaScript array method adds an item to the end of an array?",
    options: ["push()", "pop()", "shift()", "unshift()"],
    answer: "push()",
    explain: "push() appends to the end. pop() removes from the end."
  },
  {
    q: "Which HTML tag creates the largest heading?",
    options: ["<head>", "<h6>", "<h1>", "<heading>"],
    answer: "<h1>",
    explain: "<h1> is the top-level heading. <h6> is the smallest."
  },
  {
    q: "Which CSS selector targets an element with the id \"main\"?",
    options: [".main", "#main", "*main", "main()"],
    answer: "#main",
    explain: "# selects by id, . selects by class."
  },
  {
    q: "What is the output type of type([]) in Python?",
    options: ["<class 'tuple'>", "<class 'dict'>", "<class 'list'>", "<class 'set'>"],
    answer: "<class 'list'>",
    explain: "[] is an empty list literal."
  },
  {
    q: "In JavaScript, what does the === operator check?",
    options: [
      "Value only",
      "Type only",
      "Value and type",
      "Whether two variables share memory"
    ],
    answer: "Value and type",
    explain: "=== is strict equality: 5 === \"5\" is false, but 5 == \"5\" is true."
  }
];

const TIME_PER_QUESTION = 15; // seconds
const STORAGE_KEY = "codequiz-best";

/* ---------- Elements ---------- */
const $ = (id) => document.getElementById(id);
const screens = {
  start: $("start-screen"),
  quiz: $("quiz-screen"),
  result: $("result-screen")
};
const els = {
  startBtn: $("start-btn"),
  nextBtn: $("next-btn"),
  restartBtn: $("restart-btn"),
  best: $("best-score"),
  progressText: $("progress-text"),
  scoreText: $("score-text"),
  progressBar: $("progress-bar"),
  timerBar: $("timer-bar"),
  timerText: $("timer-text"),
  question: $("question-text"),
  options: $("options"),
  feedback: $("feedback"),
  finalScore: $("final-score"),
  scoreRing: $("score-ring"),
  message: $("result-message"),
  reviewList: $("review-list")
};

/* ---------- State ---------- */
let deck = [];
let index = 0;
let score = 0;
let answered = false;
let timerId = null;
let timeLeft = TIME_PER_QUESTION;
let history = [];

/* ---------- Helpers ---------- */
function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

function getBest() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === null ? null : Number(value);
  } catch (e) {
    return null;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch (e) {
    /* storage unavailable, ignore */
  }
}

function showBest() {
  const best = getBest();
  if (best === null) {
    els.best.hidden = true;
    return;
  }
  els.best.textContent = "Your best score: " + best + "/" + QUESTIONS.length;
  els.best.hidden = false;
}

/* ---------- Quiz flow ---------- */
function startQuiz() {
  deck = shuffle(QUESTIONS).map((item) => ({
    ...item,
    options: shuffle(item.options)
  }));
  index = 0;
  score = 0;
  history = [];
  showScreen("quiz");
  renderQuestion();
}

function renderQuestion() {
  const item = deck[index];
  answered = false;

  els.progressText.textContent = "Question " + (index + 1) + " of " + deck.length;
  els.scoreText.textContent = "Score: " + score;
  els.progressBar.style.width = (index / deck.length) * 100 + "%";
  els.question.textContent = item.q;
  els.feedback.hidden = true;
  els.nextBtn.hidden = true;
  els.nextBtn.textContent = index === deck.length - 1 ? "See Result" : "Next →";

  els.options.innerHTML = "";
  item.options.forEach((text, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    btn.dataset.value = text;

    const key = document.createElement("span");
    key.className = "key";
    key.textContent = String(i + 1);

    const label = document.createElement("span");
    label.textContent = text;

    btn.append(key, label);
    btn.addEventListener("click", () => selectAnswer(text));
    els.options.appendChild(btn);
  });

  startTimer();
}

function startTimer() {
  clearInterval(timerId);
  timeLeft = TIME_PER_QUESTION;
  updateTimerUI();
  timerId = setInterval(() => {
    timeLeft = Math.max(0, +(timeLeft - 0.1).toFixed(1));
    updateTimerUI();
    if (timeLeft <= 0) {
      clearInterval(timerId);
      selectAnswer(null); // time ran out
    }
  }, 100);
}

function updateTimerUI() {
  const pct = (timeLeft / TIME_PER_QUESTION) * 100;
  els.timerBar.style.width = pct + "%";
  els.timerBar.classList.toggle("warn", pct <= 50 && pct > 25);
  els.timerBar.classList.toggle("danger", pct <= 25);
  els.timerText.textContent = Math.ceil(timeLeft) + "s";
}

function selectAnswer(choice) {
  if (answered) return;
  answered = true;
  clearInterval(timerId);

  const item = deck[index];
  const correct = choice === item.answer;
  if (correct) score++;

  history.push({ q: item.q, chosen: choice, answer: item.answer, correct });

  els.options.querySelectorAll(".option").forEach((btn) => {
    btn.disabled = true;
    if (btn.dataset.value === item.answer) btn.classList.add("correct");
    else if (btn.dataset.value === choice) btn.classList.add("wrong");
  });

  const prefix =
    choice === null ? "Time's up! " : correct ? "Correct! " : "Not quite. ";
  els.feedback.textContent = prefix + item.explain;
  els.feedback.hidden = false;
  els.scoreText.textContent = "Score: " + score;
  els.nextBtn.hidden = false;
  els.nextBtn.focus();
}

function nextQuestion() {
  if (!answered) return;
  index++;
  if (index >= deck.length) showResult();
  else renderQuestion();
}

function showResult() {
  clearInterval(timerId);
  showScreen("result");

  const total = deck.length;
  const pct = Math.round((score / total) * 100);
  els.finalScore.textContent = score + "/" + total;
  els.scoreRing.style.setProperty("--pct", pct + "%");

  let message;
  if (pct === 100) message = "Perfect score! Outstanding work.";
  else if (pct >= 80) message = "Great job! You know your stuff.";
  else if (pct >= 60) message = "Good effort. A little more practice and you're there.";
  else if (pct >= 40) message = "Not bad. Review the answers below and try again.";
  else message = "Keep learning. Check the review and give it another go.";

  const best = getBest();
  if (best === null || score > best) {
    saveBest(score);
    if (best !== null) message += " New best score!";
  }
  els.message.textContent = message;

  els.reviewList.innerHTML = "";
  history.forEach((h) => {
    const li = document.createElement("li");

    const question = document.createElement("div");
    question.textContent = h.q;

    const result = document.createElement("div");
    const tag = document.createElement("span");
    tag.className = "tag " + (h.correct ? "ok" : "no");
    tag.textContent = h.correct ? "Correct: " : "Wrong: ";
    result.appendChild(tag);

    if (h.correct) {
      result.append(h.answer);
    } else {
      const yours = h.chosen === null ? "No answer" : h.chosen;
      result.append("You chose \"" + yours + "\". Answer: \"" + h.answer + "\"");
    }

    li.append(question, result);
    els.reviewList.appendChild(li);
  });
}

function goHome() {
  showBest();
  showScreen("start");
  els.startBtn.focus();
}

/* ---------- Events ---------- */
els.startBtn.addEventListener("click", startQuiz);
els.nextBtn.addEventListener("click", nextQuestion);
els.restartBtn.addEventListener("click", goHome);

document.addEventListener("keydown", (e) => {
  if (!screens.quiz.classList.contains("active")) return;

  if (!answered && e.key >= "1" && e.key <= "4") {
    const opt = deck[index].options[Number(e.key) - 1];
    if (opt !== undefined) selectAnswer(opt);
  } else if (answered && e.key === "Enter") {
    e.preventDefault();
    nextQuestion();
  }
});

showBest();