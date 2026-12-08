// State Management
const state = {
    userData: {
        grade: '',
        section: '',
        initials: '',
        emoji: ''
    },
    quizData: null,
    currentQuestionIndex: 0,
    score: 0,
};

const EMOJIS = ['😊', '😎', '🥳', '😇', '🌟', '🐱', '🐶', '🦊', '🐼', '🐨', '🦁', '🐯', '🐸', '🌈', '🍎', '🍦', '🎈', '🚀', '💎'];

// URL to your local PHP proxy (replaces direct Google Sheets call)
const API_ENDPOINT = "send_data.php";

// FALLBACK DATA (Used if running locally via file://)
// Usunięto hardkodowane dane, aby aplikacja korzystała wyłącznie z data.json


// DOM Elements
const screens = document.querySelectorAll('.screen');
const robotBubble = document.getElementById('robot-bubble');
const btnStart = document.getElementById('btn-start');
const gradeSelect = document.getElementById('grade-select');
const sectionSelect = document.getElementById('section-select');
const firstLetterInput = document.getElementById('first-letter');
const lastLetterInput = document.getElementById('last-letter');
const emojiGrid = document.getElementById('emoji-grid');

// Quiz/Story Elements
const btnToQuiz = document.getElementById('btn-to-quiz');
const storyContent = document.getElementById('story-content');
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const progressFill = document.getElementById('progress-fill');

// Result Elements
const btnRestart = document.getElementById('btn-restart');
const finalScoreDisplay = document.getElementById('final-score');
const userSummary = document.getElementById('user-summary');

// --- UTILS ---

function showScreen(screenId) {
    screens.forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function updateRobot(text, emoji = '🤖') {
    robotBubble.innerText = text;
}

function getTimestamp() {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    return `${mm}_${dd}_${hh}_${min}`;
}

// --- CORE LOGIC ---

async function initApp() {
    try {
        console.log("Attempting to fetch data.json...");
        const response = await fetch('./data.json');
        if (!response.ok) throw new Error('File not found or error loading JSON');
        state.quizData = await response.json();
        console.log("Loaded from JSON.");
    } catch (err) {
        console.error("Fetch failed:", err);
        updateRobot("Błąd ładowania danych! Upewnij się, że uruchamiasz stronę przez serwer (np. Live Server lub Render).", '⚠️');
        return; // Przerwij inicjalizację, jeśli nie ma danych
    }
    renderEmojiGrid();
    updateRobot("Witaj! Wybierz swoją klasę.", '🤖');
}

function renderEmojiGrid() {
    emojiGrid.innerHTML = '';
    EMOJIS.forEach(emoji => {
        const div = document.createElement('div');
        div.className = 'emoji-item';
        div.innerText = emoji;
        div.onclick = () => {
            document.querySelectorAll('.emoji-item').forEach(el => el.classList.remove('selected'));
            div.classList.add('selected');
            state.userData.emoji = emoji;
        };
        emojiGrid.appendChild(div);
    });
}

function startSetup() {
    const grade = gradeSelect.value;
    const section = sectionSelect.value;
    const first = firstLetterInput.value.trim().toUpperCase();
    const last = lastLetterInput.value.trim().toUpperCase();
    const emoji = state.userData.emoji;

    if (!first || !last) {
        updateRobot("Podaj inicjały!", '🤨');
        return;
    }
    if (!emoji) {
        updateRobot("Wybierz swoją emotkę!", '🤔');
        return;
    }

    state.userData = { grade, section, initials: `${first}${last}`, emoji };
    showStory();
}

function showStory() {
    const groupKey = `group_${state.userData.grade}`;
    const groupData = state.quizData[groupKey];

    if (!groupData || !groupData.story) {
        updateRobot("Brak treści dla tej klasy.", '⚠️');
        return;
    }

    storyContent.innerText = groupData.story;
    updateRobot("Przeczytaj uważnie historię!", '📖');
    showScreen('story-screen');
}

function startQuiz() {
    state.currentQuestionIndex = 0;
    state.score = 0;
    const groupKey = `group_${state.userData.grade}`;
    const groupData = state.quizData[groupKey];

    updateRobot("Powodzenia!", '😇️');
    showScreen('quiz-screen');
    renderQuestion();
}

function renderQuestion() {
    const groupKey = `group_${state.userData.grade}`;
    const groupData = state.quizData[groupKey];
    const question = groupData.questions[state.currentQuestionIndex];

    // Progress bar update
    const progress = (state.currentQuestionIndex / groupData.questions.length) * 100;
    progressFill.style.width = `${progress}%`;

    questionText.innerText = question.question;
    optionsContainer.innerHTML = '';

    question.options.forEach((option, index) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerText = option;
        btn.onclick = () => handleAnswer(index);
        optionsContainer.appendChild(btn);
    });
}

function handleAnswer(selectedIndex) {
    const groupKey = `group_${state.userData.grade}`;
    const groupData = state.quizData[groupKey];
    const question = groupData.questions[state.currentQuestionIndex];

    if (selectedIndex === question.correct) {
        state.score++;
    }

    state.currentQuestionIndex++;

    if (state.currentQuestionIndex < groupData.questions.length) {
        renderQuestion();
    } else {
        showResult();
    }
}

async function showResult() {
    const groupKey = `group_${state.userData.grade}`;
    const groupData = state.quizData[groupKey];
    progressFill.style.width = `100%`;
    
    const timestamp = getTimestamp();
    // Format: ab_1c_😀️_12_7_14_15
    const fullUserID = `${state.userData.initials.toLowerCase()}_${state.userData.grade}${state.userData.section.toLowerCase()}_${state.userData.emoji}_${timestamp}`;

    userSummary.innerText = `Uczeń: ${fullUserID}`;
    finalScoreDisplay.innerText = `${state.score} / ${groupData.questions.length}`;
    
    updateRobot("Brawo! Wynik wysłany!", '🏆');
    showScreen('result-screen');

    const payload = {
        userID: fullUserID,
        grade: state.userData.grade,
        section: state.userData.section,
        initials: state.userData.initials,
        emoji: state.userData.emoji,
        score: state.score,
        total: groupData.questions.length,
        timestamp: timestamp
    };

    // Send to local PHP proxy
    if (API_ENDPOINT) {
        try {
            const response = await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            if (response.ok) {
                console.log("Data sent to PHP proxy successfully!");
            } else {
                throw new Error('Server responded with error');
            }
        } catch (err) {
            console.error("Error sending data via proxy:", err);
        }
    } else {
        console.warn("API Endpoint not set. Data only logged to console.");
        console.table(payload);
    }
}

function restart() {
    firstLetterInput.value = '';
    lastLetterInput.value = '';
    document.querySelectorAll('.emoji-item').forEach(el => el.classList.remove('selected'));
    state.userData.emoji = '';
    showScreen('setup-screen');
    updateRobot("Zacznijmy od nowa!", '🔄');
}

// --- EVENT LISTENERS ---
btnStart.addEventListener('click', startSetup);
btnToQuiz.addEventListener('click', startQuiz);
btnRestart.addEventListener('click', restart);

initApp();
