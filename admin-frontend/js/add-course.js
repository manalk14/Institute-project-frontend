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


const apiBaseUrl = `${API_BASE_URL}/program/courses/`;

// Elements
const courseForm = document.getElementById("courseForm");
const courseName = document.getElementById("courseName");
const courseDescription = document.getElementById("courseDescription");
const courseDuration = document.getElementById("courseDuration");
const courseTableBody = document.querySelector("#courseTable tbody");
const courseAddBtn = document.getElementById("courseAddBtn");
const cancelEditBtn = document.getElementById("cancelEditCourseBtn");
const courseMessage = document.getElementById("courseMessage");
const messageText = document.getElementById("messageText");
const totalCoursesEl = document.getElementById("totalCourses");
const noCoursesRow = document.getElementById("noCoursesRow");

let courses = [];
let editCourseId = null;

// ---------- Show message ----------
function showMessage(msg, type = "success") {
    courseMessage.classList.remove("d-none", "alert-success", "alert-danger");
    courseMessage.classList.add(`alert-${type}`);
    messageText.textContent = msg;
}

// ---------- Fetch courses ----------
async function fetchCourses() {
    try {
        const res = await fetch(apiBaseUrl);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        
        const data = await res.json();
        console.log("API Response:", data);
        
        // Handle different response structures
        courses = Array.isArray(data) ? data : (data.courses || []);
        
        renderCourses();
    } catch (error) {
        showMessage("Failed to fetch courses.", "danger");
        console.error("Fetch error:", error);
    }
}

// ---------- Render courses in table ----------
function renderCourses() {
    courseTableBody.innerHTML = "";
    
    if (!noCoursesRow) {
        console.error("noCoursesRow element not found!");
        return;
    }
    
    if (courses.length === 0) {
        noCoursesRow.classList.remove("d-none");
        totalCoursesEl.textContent = 0;
        return;
    } else {
        noCoursesRow.classList.add("d-none");
    }

    courses.forEach(course => {
        const courseId = course.id || course._id;
        console.log("Rendering course:", courseId, course.name);
        
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${escapeHtml(course.name)}</td>
            <td>
                <span class="text-muted small">
                    ${course.description ? escapeHtml(course.description) : 'No description'}
                </span>
            </td>
            <td>
                <span class="badge bg-info text-dark">
                    ${course.duration_months} month${course.duration_months !== 1 ? 's' : ''}
                </span>
            </td>
            <td>
            
                <button class="btn btn-sm btn-primary me-2" onclick="editCourse(${courseId})">
                    <i class="bi bi-pencil-square"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteCourse(${courseId})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;
        courseTableBody.appendChild(tr);
    });

    totalCoursesEl.textContent = courses.length;
}

// ---------- Helper function to escape HTML ----------
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ---------- Add or Update Course ----------
courseForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = courseName.value.trim();
    const description = courseDescription.value.trim();
    const duration = parseInt(courseDuration.value);

    if (!name || !duration || duration < 1) {
        showMessage("Please fill in all required fields correctly.", "danger");
        return;
    }

    courseAddBtn.disabled = true;
    const spinner = courseAddBtn.querySelector(".spinner-border");
    if (spinner) spinner.classList.remove("d-none");

    const payload = {
        name,
        description: description || "",
        duration_months: duration
    };

    try {
        let res;
        if (editCourseId) {
            // Update course
            res = await fetch(`${apiBaseUrl}${editCourseId}/`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            showMessage("Course updated successfully.");
        } else {
            // Add course
            res = await fetch(apiBaseUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            showMessage("Course added successfully.");
        }

        if (!res.ok) throw new Error(`API request failed with status ${res.status}`);

        const data = await res.json();
        console.log("Save response:", data);
        
        editCourseId = null;
        courseForm.reset();
        cancelEditBtn.classList.add("d-none");
        await fetchCourses();
    } catch (error) {
        showMessage("Failed to save course.", "danger");
        console.error("Save error:", error);
    } finally {
        courseAddBtn.disabled = false;
        if (spinner) spinner.classList.add("d-none");
    }
});

// ---------- Edit course ----------
function editCourse(id) {
    const course = courses.find(c => (c.id || c._id) == id);
    if (!course) {
        console.error("Course not found:", id);
        return;
    }

    courseName.value = course.name;
    courseDescription.value = course.description || "";
    courseDuration.value = course.duration_months;
    
    editCourseId = id;
    cancelEditBtn.classList.remove("d-none");
    courseAddBtn.querySelector("span").textContent = "Update Course";
    
    // Scroll to form
    courseForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    courseName.focus();
}

// ---------- Cancel edit ----------
cancelEditBtn.addEventListener("click", () => {
    editCourseId = null;
    courseForm.reset();
    cancelEditBtn.classList.add("d-none");
    courseAddBtn.querySelector("span").textContent = "Add Course";
});

// ---------- Delete course ----------
async function deleteCourse(id) {
    if (!confirm("Are you sure you want to delete this course?")) return;

    try {
        const res = await fetch(`${apiBaseUrl}${id}/`, { method: "DELETE" });
        if (!res.ok) throw new Error(`Failed to delete: ${res.status}`);
        showMessage("Course deleted successfully.");
        await fetchCourses();
    } catch (error) {
        showMessage("Failed to delete course.", "danger");
        console.error("Delete error:", error);
    }
}

// ---------- Search ----------
document.getElementById("courseSearch").addEventListener("input", (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = courses.filter(c => 
        c.name.toLowerCase().includes(term) || 
        (c.description && c.description.toLowerCase().includes(term))
    );
    renderFilteredCourses(filtered);
});

function renderFilteredCourses(filtered) {
    courseTableBody.innerHTML = "";

    if (!noCoursesRow) {
        console.error("noCoursesRow element not found!");
        return;
    }

    if (filtered.length === 0) {
        noCoursesRow.classList.remove("d-none");
        return;
    } else {
        noCoursesRow.classList.add("d-none");
    }

    filtered.forEach(course => {
        const courseId = course.id || course._id;
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${escapeHtml(course.name)}</td>
            <td>
                <span class="text-muted small">
                    ${course.description ? escapeHtml(course.description) : 'No description'}
                </span>
            </td>
            <td>
                <span class="badge bg-info text-dark">
                    ${course.duration_months} month${course.duration_months !== 1 ? 's' : ''}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-primary me-2" onclick="editCourse(${courseId})">
                    <i class="bi bi-pencil-square"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteCourse(${courseId})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        `;
        courseTableBody.appendChild(tr);
    });
}

// ---------- Initial fetch ----------
fetchCourses();