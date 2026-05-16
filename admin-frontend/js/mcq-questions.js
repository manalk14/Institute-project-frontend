import { API_BASE_URL } from "./config.js";


fetch("../frontend/Header.html")
  .then(response => response.text())
  .then(html => {
    document.getElementById("nav-container").innerHTML = html;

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
  });



// ============================
// CONFIG
// ============================
const API = `${API_BASE_URL}/program/questions/`;
const EXAM_API = `${API_BASE_URL}/program/exams/`;  // Add your exam API endpoint

const qForm = document.getElementById("questionForm");
const textInput = document.getElementById("text");
const chapterInput = document.getElementById("chapter");  // Not used in API but kept for future
const marksInput = document.getElementById("marks");
const examInput = document.getElementById("exam");
const optionsContainer = document.getElementById("optionsContainer");
const addOptionBtn = document.getElementById("addOptionBtn");

const tableBody = document.getElementById("questionsTableBody");
const searchInput = document.getElementById("searchInput");
const countEl = document.getElementById("questionCount");
const alertPlaceholder = document.getElementById("alertPlaceholder");
const modalTitle = document.getElementById("modalTitle");
const saveBtn = document.getElementById("saveBtn");
const saveBtnText = document.getElementById("saveBtnText");
const formLoader = document.getElementById("formLoader");

let editingId = null;
let questions = [];
let filtered = [];
let exams = [];  // Store exams data

let qModal;

// ============================
// INIT
// ============================
document.addEventListener("DOMContentLoaded", () => {
    qModal = new bootstrap.Modal(document.getElementById("questionModal"));

    loadExams();      // Load exams first
    loadQuestions();  // Then load questions

    qForm.addEventListener("submit", handleSubmit);
    addOptionBtn.addEventListener("click", addOptionField);

    searchInput.addEventListener("input", handleSearch);

    document.getElementById("questionModal")
        .addEventListener("hidden.bs.modal", resetForm);

    // Add initial 4 option fields
    for (let i = 0; i < 4; i++) {
        addOptionField();
    }
});

// ============================
// ALERT
// ============================
function showAlert(msg, type = "success") {
    alertPlaceholder.innerHTML = `
      <div class="alert alert-${type} alert-dismissible fade show">
        ${msg}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
      </div>`;
    setTimeout(() => alertPlaceholder.innerHTML = "", 4000);
}

// ============================
// LOAD EXAMS
// ============================
async function loadExams() {
    try {
        const res = await fetch(EXAM_API);
        if (!res.ok) throw new Error("Failed to fetch exams");
        
        exams = await res.json();
        populateExamDropdown();
    } catch (err) {
        console.error("Load exams error:", err);
        showAlert("Failed to load exams", "warning");
    }
}

// ============================
// POPULATE EXAM DROPDOWN
// ============================
function populateExamDropdown() {
    examInput.innerHTML = '<option value="">-- Select Exam --</option>';
    
    exams.forEach(exam => {
        const option = document.createElement("option");
        option.value = exam.id;
        option.textContent = exam.exam_detail?.name || exam.name || `Exam ${exam.id}`;
        examInput.appendChild(option);
    });
}

// ============================
// LOAD QUESTIONS
// ============================
async function loadQuestions() {
    tableBody.innerHTML = `
        <tr><td colspan="4" class="text-center py-4">
            <div class="spinner-border spinner-border-sm me-2"></div>Loading...
        </td></tr>
    `;
    try {
        const res = await fetch(API);
        if (!res.ok) throw new Error("Failed to fetch");
        
        questions = await res.json();
        filtered = [...questions];
        renderQuestions();
    } catch (err) {
        console.error("Load error:", err);
        tableBody.innerHTML = `<tr><td colspan="5" class="text-danger text-center py-4">Failed to load questions</td></tr>`;
    }
}

// ============================
// RENDER ROWS
// ============================
function renderQuestions() {
    tableBody.innerHTML = "";

    if (!filtered.length) {
        tableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4">No questions found</td></tr>`;
        countEl.textContent = "0 questions found";
        return;
    }

    filtered.forEach(q => {
        const tr = document.createElement("tr");
        
        // Get exam name from exam_detail or fallback to exam ID
        const examName = q.exam_detail?.name || `Exam ${q.exam}`;

        tr.innerHTML = `
            <td>${escapeHtml(q.text)}</td>
            <td>${q.marks}</td>
            <td>
                ${q.options.map(o =>
                    `<div ${o.is_correct ? 'class="fw-bold text-success"' : ""}>
                        • ${escapeHtml(o.text)}
                    </div>`
                ).join("")}
            </td>
            <td class="text-center">
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary" onclick="editQuestion(${q.id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-outline-danger" onclick="deleteQuestion(${q.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </td>
        `;

        tableBody.appendChild(tr);
    });

    countEl.textContent = `${filtered.length} question${filtered.length !== 1 ? 's' : ''} found`;
}

// ============================
// ADD OPTION FIELD
// ============================
function addOptionField(text = "", isCorrect = false) {
    const row = document.createElement("div");
    row.className = "input-group mb-2";

    row.innerHTML = `
        <input type="text" class="form-control optionText" placeholder="Option text" value="${escapeHtml(text)}" required>
        <div class="input-group-text">
            <input type="checkbox" class="form-check-input optionCorrect me-1" ${isCorrect ? "checked" : ""}>
            <span class="small">Correct</span>
        </div>
        <button type="button" class="btn btn-outline-danger removeOptionBtn">
            <i class="bi bi-x"></i>
        </button>
    `;

    row.querySelector(".removeOptionBtn").onclick = () => {
        if (optionsContainer.children.length > 2) {
            row.remove();
        } else {
            showAlert("At least 2 options are required", "warning");
        }
    };

    optionsContainer.appendChild(row);
}

// ============================
// SUBMIT FORM
// ============================
async function handleSubmit(e) {
    e.preventDefault();

    const text = textInput.value.trim();
    const marks = marksInput.value;
    const exam = examInput.value;

    const optionTexts = [...document.querySelectorAll(".optionText")];
    const optionChecks = [...document.querySelectorAll(".optionCorrect")];

    const options = optionTexts.map((input, i) => ({
        text: input.value.trim(),
        is_correct: optionChecks[i].checked
    }));

    // Validation
    if (!text || !marks || !exam) {
        showAlert("Please fill all required fields", "danger");
        return;
    }

    if (options.length < 2) {
        showAlert("At least 2 options are required", "danger");
        return;
    }

    if (options.some(o => !o.text)) {
        showAlert("All options must have text", "danger");
        return;
    }

    if (!options.some(o => o.is_correct)) {
        showAlert("At least one option must be marked as correct", "warning");
        return;
    }

    // Payload matches your Django model: text, marks, exam, options
    const payload = {
        text: text,
        marks: parseFloat(marks),
        exam: parseInt(exam),
        options: options
    };

    console.log("Submitting payload:", payload);

    // Show loading state
    saveBtn.disabled = true;
    saveBtnText.textContent = editingId ? "Updating..." : "Saving...";
    formLoader.classList.remove("d-none");

    try {
        const url = editingId ? `${API}${editingId}/` : API;
        const method = editingId ? "PUT" : "POST";

        const res = await fetch(url, {
            method: method,
            body: JSON.stringify(payload),
            headers: { "Content-Type": "application/json" }
        });

        if (!res.ok) {
            const errorData = await res.json();
            console.error("Server error:", errorData);
            throw new Error(JSON.stringify(errorData));
        }

        showAlert(editingId ? "Question updated successfully!" : "Question added successfully!", "success");
        qModal.hide();
        resetForm();
        loadQuestions();
    } catch (err) {
        console.error("Save error:", err);
        showAlert("Failed to save question. Check console for details.", "danger");
    } finally {
        saveBtn.disabled = false;
        saveBtnText.textContent = "Save Question";
        formLoader.classList.add("d-none");
    }
}

// ============================
// EDIT
// ============================
function editQuestion(id) {
    const q = questions.find(x => x.id === id);
    if (!q) return;

    editingId = id;

    modalTitle.innerHTML = '<i class="bi bi-pencil me-1"></i>Edit Question';
    textInput.value = q.text;
    marksInput.value = q.marks;
    examInput.value = q.exam;

    optionsContainer.innerHTML = "";
    q.options.forEach(o => addOptionField(o.text, o.is_correct));

    qModal.show();
}

// ============================
// DELETE
// ============================
async function deleteQuestion(id) {
    if (!confirm("Are you sure you want to delete this question?")) return;

    try {
        const res = await fetch(`${API}${id}/`, { method: "DELETE" });
        if (!res.ok) throw new Error("Delete failed");
        
        showAlert("Question deleted successfully!", "success");
        loadQuestions();
    } catch (err) {
        console.error("Delete error:", err);
        showAlert("Failed to delete question", "danger");
    }
}

// ============================
// SEARCH
// ============================
function handleSearch(e) {
    const term = e.target.value.toLowerCase();
    filtered = questions.filter(q =>
        q.text.toLowerCase().includes(term)
    );
    renderQuestions();
}

// ============================
// UTILS
// ============================
function resetForm() {
    qForm.reset();
    optionsContainer.innerHTML = "";
    
    // Add default 4 options
    for (let i = 0; i < 4; i++) {
        addOptionField();
    }
    
    editingId = null;
    modalTitle.innerHTML = '<i class="bi bi-plus-circle me-1"></i>Add New Question';
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// Make functions globally accessible
window.editQuestion = editQuestion;
window.deleteQuestion = deleteQuestion;