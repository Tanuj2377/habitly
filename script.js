const STORAGE_KEY = "habitly_habits_v1";
const QUOTE_URL = "https://dummyjson.com/quotes/random";

const FALLBACK_QUOTES = [
    { quote: "Small daily improvements are the key to lasting results.", author: "Unknown" },
    { quote: "Action is the foundational key to all success.", author: "Pablo Picasso" },
    { quote: "Consistency beats intensity over time.", author: "Unknown" }
];

const DEFAULT_HABITS = [
    { id: "1", name: "Drink 2L Water", emoji: "💧", completedDates: [] },
    { id: "2", name: "Read 20 Pages", emoji: "📚", completedDates: [] },
    { id: "3", name: "Morning Walk", emoji: "🏃", completedDates: [] },
    { id: "4", name: "10-Min Stretch", emoji: "🧘", completedDates: [] },
    { id: "5", name: "Code for 45 Mins", emoji: "💻", completedDates: [] }
];

let selectedEmoji = "💧";
let habits = loadHabits();

const habitForm = document.getElementById("habit-form");
const habitInput = document.getElementById("habit-input");
const emojiPicker = document.getElementById("emoji-picker");
const formMessage = document.getElementById("form-message");
const habitGrid = document.getElementById("habit-grid");
const emptyState = document.getElementById("empty-state");
const doneTodayStat = document.getElementById("done-today-stat");
const todayDateEl = document.getElementById("today-date");
const quoteTextEl = document.getElementById("quote-text");
const quoteAuthorEl = document.getElementById("quote-author");

function getTodayKey() {
    return new Date().toLocaleDateString("en-CA");
}

function formatDisplayDate() {
    return new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function loadHabits() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw === null) return [...DEFAULT_HABITS];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [...DEFAULT_HABITS];
    } catch {
        return [...DEFAULT_HABITS];
    }
}

function saveHabits() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
    } catch {}
}

function escapeHtml(text) {
    return text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function createHabitCard(habit) {
    const today = getTodayKey();
    const isDoneToday = habit.completedDates.includes(today);

    return `
        <article class="habit-card" data-id="${escapeHtml(habit.id)}">
            <div class="habit-card-top">
                <span class="habit-emoji" aria-hidden="true">${escapeHtml(habit.emoji)}</span>
                <button
                    type="button"
                    class="delete-btn"
                    data-action="delete"
                    aria-label="Delete ${escapeHtml(habit.name)}"
                >🗑</button>
            </div>
            <h3 class="habit-name">${escapeHtml(habit.name)}</h3>
            <p class="habit-meta">${habit.completedDates.length} total completions</p>
            <button
                type="button"
                class="complete-btn ${isDoneToday ? "is-done" : ""}"
                data-action="toggle"
            >${isDoneToday ? "Done today ✓" : "Mark as done"}</button>
        </article>
    `;
}

function updateSummary() {
    const today = getTodayKey();
    const completedCount = habits.filter((h) => h.completedDates.includes(today)).length;
    doneTodayStat.textContent = `${completedCount}/${habits.length}`;
}

function render() {
    const hasHabits = habits.length > 0;
    emptyState.hidden = hasHabits;
    habitGrid.innerHTML = hasHabits ? habits.map(createHabitCard).join("") : "";
    updateSummary();
}

function addHabit(rawName) {
    const name = rawName.trim();
    if (!name) {
        formMessage.textContent = "Please enter a habit name.";
        return;
    }

    const isDuplicate = habits.some(
        (habit) => habit.name.toLowerCase() === name.toLowerCase()
    );
    if (isDuplicate) {
        formMessage.textContent = "That habit already exists.";
        return;
    }

    formMessage.textContent = "";
    habits.push({
        id: String(Date.now()),
        name,
        emoji: selectedEmoji,
        completedDates: []
    });

    saveHabits();
    render();
    habitInput.value = "";
    habitInput.focus();
}

function toggleCompleteToday(id) {
    const today = getTodayKey();
    habits = habits.map((habit) => {
        if (habit.id !== id) return habit;
        const alreadyDone = habit.completedDates.includes(today);
        const completedDates = alreadyDone
            ? habit.completedDates.filter((d) => d !== today)
            : [...habit.completedDates, today];
        return { ...habit, completedDates };
    });

    saveHabits();
    render();
}

function deleteHabit(id) {
    const target = habits.find((habit) => habit.id === id);
    if (!target) return;

    const confirmed = window.confirm(`Delete "${target.name}"?`);
    if (!confirmed) return;

    habits = habits.filter((habit) => habit.id !== id);
    saveHabits();
    render();
}

async function loadDailyQuote() {
    quoteTextEl.textContent = "Loading...";
    quoteAuthorEl.textContent = "";

    try {
        const response = await fetch(QUOTE_URL);
        if (!response.ok) throw new Error("Quote request failed");
        const data = await response.json();
        quoteTextEl.textContent = `“${data.quote}”`;
        quoteAuthorEl.textContent = `— ${data.author}`;
    } catch {
        const fallback = FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
        quoteTextEl.textContent = `“${fallback.quote}”`;
        quoteAuthorEl.textContent = `— ${fallback.author}`;
    }
}

emojiPicker.addEventListener("click", (event) => {
    const btn = event.target.closest(".emoji-btn");
    if (!btn) return;

    selectedEmoji = btn.dataset.emoji;
    emojiPicker.querySelectorAll(".emoji-btn").forEach((el) => {
        el.classList.toggle("active", el === btn);
    });
});

habitForm.addEventListener("submit", (event) => {
    event.preventDefault();
    addHabit(habitInput.value);
});

habitGrid.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const card = button.closest(".habit-card");
    if (!card) return;

    const id = card.dataset.id;
    const action = button.dataset.action;

    if (action === "toggle") toggleCompleteToday(id);
    if (action === "delete") deleteHabit(id);
});

todayDateEl.textContent = formatDisplayDate();
render();
loadDailyQuote();