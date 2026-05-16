import { API_BASE_URL } from "./config.js";

fetch("../frontend/Header.html")
  .then(response => response.text())
  .then(html => {
    document.getElementById("nav-container").innerHTML = html;

    const navbar = document.getElementById("mainNavbar");

    window.addEventListener("scroll", () => {
      if (window.scrollY > 50) navbar.classList.add("navbar-scrolled");
      else navbar.classList.remove("navbar-scrolled");
    });
  });


const OFFLINE_API = `${API_BASE_URL}/student/results/offline`;
const STUDENT_API = `${API_BASE_URL}/student/student-info`;
const EXAMTYPE_API = `${API_BASE_URL}/program/examstype`;

let studentMap = {};
let currentResults = []; // Store results for later reference

// Get CSRF token from cookie
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

const CSRF_TOKEN = getCookie('csrftoken');

function calculateGrade(percent) {
    if (percent >= 90) return "A+";
    if (percent >= 80) return "A";
    if (percent >= 70) return "B";
    if (percent >= 60) return "C";
    if (percent >= 50) return "D";
    if (percent >= 40) return "E";
    return "F";
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
    loadStudents();
    loadExamTypes();
    loadOfflineMarks();
    setupEventListeners();
});

// Setup Event Listeners (proper delegation instead of inline onclick)
function setupEventListeners() {
    document.getElementById("result-table-body").addEventListener("click", (e) => {
        if (e.target.classList.contains("edit-btn")) {
            const id = e.target.dataset.id;
            const marks = e.target.dataset.marks;
            const total = e.target.dataset.total;
            openEdit(id, marks, total);
        }

        if (e.target.classList.contains("delete-btn")) {
            const id = e.target.dataset.id;
            deleteMarks(id);
        }
    });

    document.getElementById("save-edit-btn").addEventListener("click", saveEdit);
}

// Load Students
async function loadStudents() {
    try {
        let res = await fetch(STUDENT_API);
        if (!res.ok) throw new Error(`Failed to load students: ${res.status}`);
        
        let data = await res.json();
        let select = document.getElementById("student-select");

        select.innerHTML = `<option value="">Select student</option>`;

        data.forEach(s => {
            studentMap[s.id] = {
                course_id: s.course.id,
                batch_id: s.batch.id
            };

            let opt = document.createElement("option");
            opt.value = s.id;
            opt.textContent = `${s.user.first_name} ${s.user.last_name}`;
            select.appendChild(opt);
        });
    } catch (err) {
        console.error("Error loading students:", err);
        alert("Failed to load students");
    }
}

// Load Exam Types
async function loadExamTypes() {
    try {
        let res = await fetch(EXAMTYPE_API);
        if (!res.ok) throw new Error(`Failed to load exam types: ${res.status}`);
        
        let data = await res.json();
        let select = document.getElementById("exam-type-select");

        select.innerHTML = `<option value="">Select exam</option>`;

        data.forEach(e => {
            let opt = document.createElement("option");
            opt.value = e.id;
            opt.textContent = e.name;
            select.appendChild(opt);
        });
    } catch (err) {
        console.error("Error loading exam types:", err);
        alert("Failed to load exam types");
    }
}

// Add Marks
document.getElementById("add-marks-form").addEventListener("submit", async (e) => {
    e.preventDefault();

    let studentId = document.getElementById("student-select").value;
    
    if (!studentId) {
        alert("Please select a student");
        return;
    }

    let marks = Number(document.getElementById("marks-input").value);
    let total = Number(document.getElementById("total-input").value);
    let examTypeId = document.getElementById("exam-type-select").value;

    if (!examTypeId) {
        alert("Please select an exam type");
        return;
    }

    let percent = (marks / total) * 100;
    let grade = document.getElementById("grade-select").value || calculateGrade(percent);
    let passValue = document.getElementById("pass-select").value;
    let isPass = passValue === "" ? percent >= 40 : passValue === "true";

    let payload = {
        student_id: parseInt(studentId),
        course_id: studentMap[studentId].course_id,
        batch_id: studentMap[studentId].batch_id,
        exam_type_id: parseInt(examTypeId),
        marks_obtained: marks,
        total_marks: total,
        grade: grade,
        is_pass: isPass,
        remarks: document.getElementById("remarks-input").value,
        exam_mode: "offline"
    };

    try {
        let res = await fetch(OFFLINE_API + "/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": CSRF_TOKEN
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`Server error: ${res.status} - ${errorText}`);
        }

        alert("Marks added successfully!");
        document.getElementById("add-marks-form").reset();
        loadOfflineMarks();
    } catch (err) {
        console.error("Error adding marks:", err);
        alert("Error adding marks: " + err.message);
    }
});

// Load Marks Table
async function loadOfflineMarks() {
    try {
        let res = await fetch(OFFLINE_API + "/");
        if (!res.ok) throw new Error(`Failed to load marks: ${res.status}`);
        
        let data = await res.json();
        currentResults = data; // Store for reference
        let tbody = document.getElementById("result-table-body");

        tbody.innerHTML = "";

        if (data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted">No records found</td></tr>`;
            return;
        }

        data.forEach(result => {
            let student = result.student.user;
            let percent = ((result.marks_obtained / result.total_marks) * 100).toFixed(2);

            let row = document.createElement("tr");
            row.innerHTML = `
                <td>${student.first_name} ${student.last_name}</td>
                <td>${result.course.name}</td>
                <td>${result.batch.name}</td>
                <td>${result.marks_obtained} / ${result.total_marks}</td>
                <td>${percent}%</td>
                <td>${result.grade}</td>
                <td>${result.is_pass ? "Yes" : "No"}</td>
                <td>
                    <button class="btn btn-sm btn-warning edit-btn" 
                        data-id="${result.id}"
                        data-marks="${result.marks_obtained}"
                        data-total="${result.total_marks}"
                        title="Edit marks">
                        Edit
                    </button>
                    <button class="btn btn-sm btn-danger delete-btn"
                        data-id="${result.id}"
                        title="Delete record">
                        Delete
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (err) {
        console.error("Error loading offline marks:", err);
        alert("Failed to load marks data");
    }
}

// Open Edit Modal
function openEdit(id, marks, total) {
    document.getElementById("edit-id").value = id;
    document.getElementById("edit-marks").value = marks;
    document.getElementById("edit-total").value = total;

    new bootstrap.Modal(document.getElementById("editModal")).show();
}

// Save Edit
async function saveEdit() {
    let id = document.getElementById("edit-id").value;
    let marks = Number(document.getElementById("edit-marks").value);
    let total = Number(document.getElementById("edit-total").value);

    if (!id || marks < 0 || total <= 0) {
        alert("Please enter valid marks and total");
        return;
    }

    let percent = (marks / total) * 100;

    let payload = {
        marks_obtained: marks,
        total_marks: total,
        grade: calculateGrade(percent),
        is_pass: percent >= 40
    };

    try {
        let res = await fetch(OFFLINE_API + "/" + id + "/", {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": CSRF_TOKEN
            },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`Server error: ${res.status} - ${errorText}`);
        }

        alert("Marks updated successfully!");
        loadOfflineMarks();
        bootstrap.Modal.getInstance(document.getElementById("editModal")).hide();
    } catch (err) {
        console.error("Error saving marks:", err);
        alert("Error updating marks: " + err.message);
    }
}

// Delete Marks
async function deleteMarks(id) {
    if (!confirm("Are you sure you want to delete this marks entry?")) return;

    try {
        let res = await fetch(OFFLINE_API + "/" + id + "/", {
            method: "DELETE",
            headers: {
                "X-CSRFToken": CSRF_TOKEN
            }
        });

        if (!res.ok && res.status !== 204) {
            const errorText = await res.text();
            throw new Error(`Server error: ${res.status} - ${errorText}`);
        }

        alert("Record deleted successfully!");
        loadOfflineMarks();
    } catch (err) {
        console.error("Error deleting marks:", err);
        alert("Error deleting record: " + err.message);
    }
}

// Search
document.getElementById("search-input").addEventListener("input", () => {
    let search = document.getElementById("search-input").value.toLowerCase();
    let rows = document.querySelectorAll("#result-table-body tr");

    rows.forEach(row => {
        row.style.display = row.innerText.toLowerCase().includes(search) ? "" : "none";
    });
});