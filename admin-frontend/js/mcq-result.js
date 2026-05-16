import { API_BASE_URL } from "./config.js";

// Load header
fetch("../frontend/Header.html")
    .then(res => res.text())
    .then(html => {
        document.getElementById("nav-container").innerHTML = html;
    });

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

document.addEventListener("DOMContentLoaded", () => {

    const API_URL = `${API_BASE_URL}/student/results/online`;
    const CSRF_TOKEN = getCookie('csrftoken');

    let apiData = { results: [], courses: [], batches: [] };

    // Fetch results
    fetch(API_URL)
        .then(res => res.json())
        .then(data => {
            apiData.results = data.map(item => ({
                recordId: item.id,
                studentId: item.student.id,  // Store the actual student ID
                student_id: item.student.id,  // For API submission
                admissionNumber: item.student.admission_number,
                name: `${item.student.user.first_name} ${item.student.user.last_name}`,
                course: item.course.name,
                batch: item.batch.name,
                score: item.marks_obtained,
                total: item.total_marks,
                percentage: ((item.marks_obtained / item.total_marks) * 100).toFixed(2),
                remarks: item.remarks,
                exam_type_id: item.exam_type.id,  // Store for API
                exam_mode: item.exam_mode  // Store for API
            }));

            apiData.courses = [...new Set(data.map(item => item.course.name))];
            apiData.batches = [...new Set(data.map(item => item.batch.name))];

            initializeUI();
        })
        .catch(err => console.error("API error", err));

    function initializeUI() {
        populateFilters();
        populateTable();
        setupListeners();
    }

    function populateFilters() {
        let cSel = document.getElementById("course-select");
        let bSel = document.getElementById("batch-select");

        apiData.courses.forEach(c => {
            let opt = document.createElement("option");
            opt.value = c;
            opt.textContent = c;
            cSel.appendChild(opt);
        });

        apiData.batches.forEach(b => {
            let opt = document.createElement("option");
            opt.value = b;
            opt.textContent = b;
            bSel.appendChild(opt);
        });
    }

    function populateTable(filtered = null) {
        let tbody = document.getElementById("results-table-body");
        tbody.innerHTML = "";

        const results = filtered || apiData.results;

        results.forEach(res => {
            let row = document.createElement("tr");
            row.innerHTML = `
                <td>${res.admissionNumber}</td>
                <td>${res.name}</td>
                <td>${res.course}</td>
                <td>${res.score}</td>
                <td>${res.total}</td>
                <td>${res.percentage}%</td>
                <td>
                    <button class="btn btn-warning btn-sm edit-btn" data-id="${res.recordId}">Edit</button>
                    <button class="btn btn-danger btn-sm delete-btn" data-id="${res.recordId}">Delete</button>
                </td>
            `;
            tbody.appendChild(row);
        });

        document.querySelectorAll(".edit-btn").forEach(btn => btn.addEventListener("click", openEditModal));
        document.querySelectorAll(".delete-btn").forEach(btn => btn.addEventListener("click", deleteRecord));
    }

    function setupListeners() {
        document.getElementById("filter-form").addEventListener("submit", e => {
            e.preventDefault();

            const course = document.getElementById("course-select").value;
            const batch = document.getElementById("batch-select").value;
            const name = document.getElementById("student-name").value.toLowerCase();

            const filtered = apiData.results.filter(r =>
                (!course || r.course === course) &&
                (!batch || r.batch === batch) &&
                (!name || r.name.toLowerCase().includes(name))
            );

            populateTable(filtered);
        });

        document.getElementById("save-edit").addEventListener("click", saveEdit);
    }

    // ---------- EDIT ----------
    let editModal = new bootstrap.Modal(document.getElementById("editModal"));

    function openEditModal(e) {
        const id = e.target.dataset.id;
        const item = apiData.results.find(r => r.recordId == id);

        document.getElementById("edit-id").value = id;
        document.getElementById("edit-name").value = item.name;
        document.getElementById("edit-score").value = item.score;
        document.getElementById("edit-total").value = item.total;
        document.getElementById("edit-remarks").value = item.remarks;

        editModal.show();
    }

    function saveEdit() {
        const id = document.getElementById("edit-id").value;
        const item = apiData.results.find(r => r.recordId == id);
        
        const updated = {
            student_id: item.student_id,
            exam_type_id: item.exam_type_id,
            exam_mode: item.exam_mode,
            marks_obtained: Number(document.getElementById("edit-score").value),
            total_marks: Number(document.getElementById("edit-total").value),
            remarks: document.getElementById("edit-remarks").value
        };

        console.log("Sending update payload:", updated);

        fetch(`${API_URL}/${id}/`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": CSRF_TOKEN
            },
            body: JSON.stringify(updated)
        })
            .then(res => {
                if (!res.ok) {
                    return res.text().then(text => {
                        console.error("Server response:", text);
                        throw new Error(`Update failed with status ${res.status}: ${text}`);
                    });
                }
                return res.json();
            })
            .then(() => {
                editModal.hide();
                location.reload();
            })
            .catch(err => {
                console.error("Error:", err);
                alert("Error updating record: " + err.message);
            });
    }

    // ---------- DELETE ----------
    function deleteRecord(e) {
        const id = e.target.dataset.id;

        if (!confirm("Are you sure you want to delete this record?")) return;

        fetch(`${API_URL}/${id}/`, {
            method: "DELETE",
            headers: {
                "X-CSRFToken": CSRF_TOKEN
            }
        })
            .then(res => {
                if (res.status === 204) {
                    location.reload();
                } else if (!res.ok) {
                    return res.text().then(text => {
                        console.error("Server response:", text);
                        throw new Error(`Delete failed with status ${res.status}`);
                    });
                }
            })
            .catch(err => {
                console.error("Error:", err);
                alert("Error deleting record: " + err.message);
            });
    }
});