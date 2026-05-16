import { API_BASE_URL } from "./config.js";

// API URL
const EXAM_API = `${API_BASE_URL}/program/exams/`;

// Elements
const tableBody = document.getElementById("examsTableBody");
const noExamsMessage = document.getElementById("noExamsMessage");

// Convert "HH:MM:SS" to readable minutes
function formatDuration(t) {
    if (!t) return "0 min";
    const [h, m, s] = t.split(":").map(Number);
    const total = h * 60 + m;
    return `${total} minutes`;
}

// Fetch exams from DRF
async function loadExams() {
    try {
        const res = await fetch(EXAM_API);
        const exams = await res.json();

        // In case pagination is ON (DRF default)
        const examsData = Array.isArray(exams) ? exams : exams.results;

        renderExamsTable(examsData);

    } catch (err) {
        console.error("API Error:", err);
        noExamsMessage.style.display = "block";
    }
}

// Render exams into table
function renderExamsTable(exams) {
    tableBody.innerHTML = "";

    if (!exams || exams.length === 0) {
        noExamsMessage.style.display = "block";
        return;
    }

    noExamsMessage.style.display = "none";

    exams.forEach(exam => {
        console.log(exam)
        const row = document.createElement("tr");
        row.classList.add("fade-in");

        // Default status
        let statusClass = "status-available";
        let statusText = "Available";

        // Your backend has no status field, so define rule for frontend
        statusText = "Available";
        statusClass = "status-available";

        row.innerHTML = `
            <td>${exam.id}</td>
            <td>
                <div class="exam-name">${exam.name}</div>
                <div class="exam-duration">
                    <i class="bi bi-clock"></i>
                    ${formatDuration(exam.duration)} • ${exam.question_count} questions
                </div>
            </td>
            <td class="exam-subject">${exam.subject_detail?.name || "N/A"}</td>
            <td>${formatDuration(exam.duration)}</td>
            <td>
                <span class="status-badge ${statusClass}">${statusText}</span>
            </td>
            <td>
                <a href="exam.html?examId=${exam.id}" class="btn-start">
                    <i class="bi bi-play-circle"></i>
                    Start Exam
                </a>
            </td>
        `;

        // Start button → save exam → redirect
        const startBtn = row.querySelector(".btn-start");
        startBtn.addEventListener("click", (e) => {
            e.preventDefault();
            localStorage.setItem("selectedExam", JSON.stringify(exam));
            window.location.href = `exam.html?examId=${exam.id}`;
        });

        tableBody.appendChild(row);
    });
}

// Initialize on page load
document.addEventListener("DOMContentLoaded", function () {
    loadExams();

    // Load navbar
    fetch("../frontend/Header.html")
        .then(response => response.text())
        .then(html => {
            document.getElementById("nav-condainer").innerHTML = html;

            setTimeout(() => {
                const navbar = document.getElementById("mainNavbar");
                if (navbar) {
                    window.addEventListener("scroll", () => {
                        if (window.scrollY > 50) {
                            navbar.classList.add("navbar-scrolled");
                        } else {
                            navbar.classList.remove("navbar-scrolled");
                        }
                    });
                }
            }, 100);
        })
        .catch(error => {
            console.error("Navbar load error:", error);
        });
});
