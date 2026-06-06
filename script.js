const durations = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

const labels = {
  focus: "Focus time",
  short: "Breathe a little",
  long: "Long reset",
};

const colors = {
  focus: "#ec7b62",
  short: "#789b82",
  long: "#9a8abd",
};

const timeDisplay = document.querySelector("#timeDisplay");
const modeLabel = document.querySelector("#modeLabel");
const statusText = document.querySelector("#statusText");
const startPause = document.querySelector("#startPause");
const resetButton = document.querySelector("#resetButton");
const sessionCount = document.querySelector("#sessionCount");
const focusMinutes = document.querySelector("#focusMinutes");
const cycleHint = document.querySelector("#cycleHint");
const progressBar = document.querySelector(".progress-ring__bar");
const modeTabs = document.querySelectorAll(".mode-tab");
const soundButton = document.querySelector("#soundButton");
const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskList = document.querySelector("#taskList");
const clearTasks = document.querySelector("#clearTasks");

let mode = "focus";
let remaining = durations[mode];
let timerId = null;
let completedSessions = 0;
let completedFocusMinutes = 0;
let audioContext = null;
let ambientOn = false;

const circumference = 2 * Math.PI * 96;
progressBar.style.strokeDasharray = String(circumference);

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function render() {
  const total = durations[mode];
  const progress = 1 - remaining / total;
  progressBar.style.strokeDashoffset = String(progress * circumference);
  progressBar.style.stroke = colors[mode];
  timeDisplay.textContent = formatTime(remaining);
  modeLabel.textContent = labels[mode];
  startPause.textContent = timerId ? "Pause" : "Start";
  sessionCount.textContent = completedSessions;
  focusMinutes.textContent = completedFocusMinutes;
  cycleHint.textContent = `${(completedSessions % 4) + 1}/4`;
  document.title = `${formatTime(remaining)} - Bryan's Pomodoro`;
}

function stopTimer() {
  clearInterval(timerId);
  timerId = null;
}

function setMode(nextMode) {
  mode = nextMode;
  remaining = durations[mode];
  stopTimer();
  modeTabs.forEach((tab) => tab.classList.toggle("is-active", tab.dataset.mode === mode));
  statusText.textContent = mode === "focus" ? "Ready when you are" : "Rest without guilt";
  render();
}

function chime() {
  if (!audioContext) {
    audioContext = new AudioContext();
  }

  const now = audioContext.currentTime;
  [523.25, 659.25, 783.99].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now + index * 0.12);
    gain.gain.linearRampToValueAtTime(0.09, now + index * 0.12 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.12 + 0.42);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(now + index * 0.12);
    oscillator.stop(now + index * 0.12 + 0.45);
  });
}

function completeSession() {
  stopTimer();
  chime();

  if (mode === "focus") {
    completedSessions += 1;
    completedFocusMinutes += durations.focus / 60;
    setMode(completedSessions % 4 === 0 ? "long" : "short");
    statusText.textContent = "Focus complete. Go refill your cup.";
  } else {
    setMode("focus");
    statusText.textContent = "Break complete. Ease back in.";
  }
}

function tick() {
  remaining -= 1;

  if (remaining <= 0) {
    remaining = 0;
    render();
    completeSession();
    return;
  }

  render();
}

startPause.addEventListener("click", async () => {
  if (timerId) {
    stopTimer();
    statusText.textContent = "Paused. Still counts as care.";
    render();
    return;
  }

  if (ambientOn && !audioContext) {
    audioContext = new AudioContext();
  }

  timerId = setInterval(tick, 1000);
  statusText.textContent = mode === "focus" ? "In your soft focus era" : "Let your brain wander";
  render();
});

resetButton.addEventListener("click", () => {
  remaining = durations[mode];
  stopTimer();
  statusText.textContent = "Fresh start, no drama";
  render();
});

modeTabs.forEach((tab) => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
});

soundButton.addEventListener("click", async () => {
  ambientOn = !ambientOn;
  soundButton.setAttribute("aria-pressed", String(ambientOn));
  soundButton.setAttribute("aria-label", ambientOn ? "Ambient chime on" : "Ambient chime off");

  if (ambientOn) {
    chime();
  }
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = taskInput.value.trim();

  if (!value) {
    taskInput.focus();
    return;
  }

  const item = document.createElement("li");
  item.innerHTML = `
    <label>
      <input type="checkbox" />
      <span></span>
    </label>
  `;
  item.querySelector("span").textContent = value;
  taskList.prepend(item);
  taskInput.value = "";
  taskInput.focus();
});

clearTasks.addEventListener("click", () => {
  taskList.querySelectorAll("input:checked").forEach((checkbox) => {
    checkbox.closest("li").remove();
  });
});

render();
