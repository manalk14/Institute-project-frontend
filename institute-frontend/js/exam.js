import { API_BASE_URL } from "./config.js";

// API URL
const QUESTIONS_API = `${API_BASE_URL}/program/questions/`;

// State
let questionsData = [];
let currentQuestion = 0;
let answers = [];
let selectedOption = null;

let startTime;
let timerInterval;
let examDurationSeconds = 3600;
let timeLeft = examDurationSeconds;

// DOM Elements
const questionText = document.getElementById("questionText");
const optionsContainer = document.getElementById("optionsContainer");
const questionCounter = document.getElementById("questionCounter");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const submitBtn = document.getElementById("submitBtn");
const skipBtn = document.getElementById("skipBtn");
const timerElement = document.getElementById("timer");
const examTitle = document.getElementById("examTitle");
const resultModal = document.getElementById("resultModal");
const finalScore = document.getElementById("finalScore");
const resultMessage = document.getElementById("resultMessage");
const timeTaken = document.getElementById("timeTaken");
const closeResultBtn = document.getElementById("closeResultBtn");

// Format time
function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

// Timer
function startTimer() {
    startTime = new Date();
    timerInterval = setInterval(() => {
        timeLeft--;
        timerElement.textContent = formatTime(timeLeft);

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            finishExam();
        }
    }, 1000);
}

// UI Load Question
function loadQuestion(index) {
    currentQuestion = index;
    const q = questionsData[index];

    questionText.innerHTML = `<span class="question-number">${index + 1}.</span> ${q.text}`;
    optionsContainer.innerHTML = "";
    selectedOption = null;

    const labels = ["A", "B", "C", "D"];

    q.options.forEach((opt, idx) => {
        const div = document.createElement("div");
        div.className = "option";
        div.innerHTML = `
            <div class="option-label">${labels[idx]}</div>
            <div class="option-text">${opt.text}</div>
        `;

        div.addEventListener("click", () => selectOption(idx, div));
        optionsContainer.appendChild(div);
    });

    questionCounter.textContent = `Question ${index + 1} of ${questionsData.length}`;
    progressBar.style.width = `${((index + 1) / questionsData.length) * 100}%`;
    progressText.textContent = `${index + 1}/${questionsData.length}`;
}

// Select Option
function selectOption(idx, element) {
    document.querySelectorAll(".option").forEach(o => o.classList.remove("selected"));
    element.classList.add("selected");
    selectedOption = idx;

    submitBtn.disabled = false;
}

// Submit Answer
function submitAnswer() {

    if (selectedOption === null) return;

    const q = questionsData[currentQuestion];
    const chosen = q.options[selectedOption];

    answers.push({
        questionId: q.id,
        selectedOption: selectedOption,
        isCorrect: chosen.is_correct === true
    });

    if (currentQuestion < questionsData.length - 1) {
        loadQuestion(currentQuestion + 1);
    } else {
        finishExam();
    }
}

// Skip Question
function skipQuestion() {
    const q = questionsData[currentQuestion];

    answers.push({
        questionId: q.id,
        selectedOption: null,
        isCorrect: false,
        skipped: true
    });

    if (currentQuestion < questionsData.length - 1) {
        loadQuestion(currentQuestion + 1);
    } else {
        finishExam();
    }
}


function decodeJWT(token) {
    const payloadBase64 = token.split(".")[1];
    const decoded = atob(payloadBase64);
    return JSON.parse(decoded);
}

// Finish Exam
async function finishExam() {

    clearInterval(timerInterval);

    const correct = answers.filter(a => a.isCorrect).length;
    const total = questionsData.length;

    finalScore.textContent = `${correct}/${total}`;

    const end = new Date();
    const diff = end - startTime;
    const secondsTaken = Math.floor(diff / 1000);
    timeTaken.textContent = formatTime(secondsTaken);

    let msg = "";
    if (correct === total) msg = "Perfect score. Excellent performance.";
    else if (correct >= total * 0.7) msg = "Good job. Strong score.";
    else if (correct >= total * 0.5) msg = "You passed. Keep improving.";
    else msg = "More practice is needed.";

    resultMessage.textContent = msg;

    const storedExam = JSON.parse(localStorage.getItem("selectedExam"));
    const token = localStorage.getItem("access");
    const decoded = decodeJWT(token);
    const userId = decoded.user_id;

    // Fetch student details
    bringbackStudentid(userId);

    const studentId = localStorage.getItem("student_id");
    console.log(storedExam.exam_mode)
    const resultData = {
        marks_obtained: correct,
        total_marks: total,
        remarks: msg,
        student_id: parseInt(studentId),
        exam_type_id: storedExam.exam_type,
        exam_mode: storedExam.exam_mode
    };
    console.log(resultData)

    await submitResultToAPI(resultData);

    resultModal.style.display = "flex";
}

async function bringbackStudentid(userId) {

   const res = await fetch(`${API_BASE_URL}/from-user/${userId}/`);
    const data = await res.json();

    if (data.student_id) {
        localStorage.setItem("student_id", data.student_id);
        return data.student_id;
    } else {
        console.error("Student not found");
        return null;
    }
}

async function submitResultToAPI(resultData) {
    try {
        const response = await fetch(`${API_BASE_URL}/student/result/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(resultData)
        });

        const data = await response.json();
        console.log("Result saved:", data);
        return data;

    } catch (err) {
        console.error("Error posting result:", err);
    }
}

// Fetch Questions from API
async function fetchQuestions(examId) {
    const res = await fetch(`${QUESTIONS_API}?exam=${examId}`);
    const data = await res.json();
    questionsData = data;
    loadQuestion(0);
    startTimer();
}

// Init
function initExam() {
    const storedExam = JSON.parse(localStorage.getItem("selectedExam"));
    if (!storedExam) {
        alert("No exam selected.");
        return;
    }

    examTitle.textContent = storedExam.name;

    // Convert duration "HH:MM:SS" to seconds
    const [h, m, s] = storedExam.duration.split(":").map(Number);
    examDurationSeconds = h * 3600 + m * 60 + s;
    timeLeft = examDurationSeconds;

    fetchQuestions(storedExam.id);

    submitBtn.addEventListener("click", submitAnswer);
    skipBtn.addEventListener("click", skipQuestion);
    closeResultBtn.addEventListener("click", () => {
        window.location.href = "mcq-exam_list.html";
    });

    fetch("../frontend/Header.html")
        .then(r => r.text())
        .then(html => {
            document.getElementById("nav-condainer").innerHTML = html;
            setTimeout(() => {
                const navbar = document.getElementById("mainNavbar");
                if (navbar) {
                    window.addEventListener("scroll", () => {
                        if (window.scrollY > 50) navbar.classList.add("navbar-scrolled");
                        else navbar.classList.remove("navbar-scrolled");
                    });
                }
            }, 100);
        });
}

document.addEventListener("DOMContentLoaded", initExam);

