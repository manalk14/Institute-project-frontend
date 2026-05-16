import { API_BASE_URL } from "./config.js";

// ============================
// LOAD HEADER
// ============================
fetch("../frontend/Header.html")
  .then(res => res.text())
  .then(html => {
    document.getElementById("nav-container").innerHTML = html;
    const navbar = document.getElementById("mainNavbar");
    if (navbar) {
      window.addEventListener("scroll", () => {
        navbar.classList.toggle("navbar-scrolled", window.scrollY > 50);
      });
    }
  })
  .catch(err => console.error("Header load error:", err));


// ============================
// DATE PICKER
// ============================
$(document).ready(function () {
  $('#attendanceDate').datepicker({
    format: 'dd/mm/yyyy',
    autoclose: true,
    todayHighlight: true,
    orientation: "bottom",
    endDate: new Date()
  });
});


// =========================
// LOAD COURSES
// =========================
const courseSelect = document.getElementById("course");

fetch(`${API_BASE_URL}/program/courses/`)
  .then((res) => res.json())
  .then((data) => {
    data.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.name;
      courseSelect.appendChild(opt);
    });
  });

// =========================
// LOAD BATCHES
// =========================
const batchSelect = document.getElementById("batch");

fetch(`${API_BASE_URL}/program/batches/`)
  .then((res) => res.json())
  .then((data) => {
    data.forEach((b) => {
      const opt = document.createElement("option");
      opt.value = b.id;
      opt.textContent = `${b.name} (${b.start_date} to ${b.end_date})`;
      batchSelect.appendChild(opt);
    });
  });
  
// ============================
// API ENDPOINTS
// ============================
const API_STUDENTS = `${API_BASE_URL}/student/student-info/`;


// ============================
// ATTENDANCE LOG (Hardcoded sample you provided)
// You can replace by live API later
// ============================
const attendanceLog = [
  { uid: 1092, user_id: "1", timestamp: "2025-05-15 09:48:34", status: 1 },
  { uid: 1093, user_id: "6", timestamp: "2025-05-15 13:01:29", status: 1 },
  { uid: 1094, user_id: "6", timestamp: "2025-05-15 13:31:27", status: 1 },
  { uid: 1095, user_id: "5", timestamp: "2025-05-15 14:00:24", status: 1 },
  { uid: 1096, user_id: "5", timestamp: "2025-05-15 14:22:09", status: 1 },
  { uid: 1097, user_id: "1", timestamp: "2025-05-15 16:41:49", status: 1 },
  { uid: 1098, user_id: "1", timestamp: "2025-05-15 16:43:04", status: 2 },
  { uid: 1099, user_id: "6", timestamp: "2025-05-15 17:17:43", status: 1 },
  { uid: 1100, user_id: "5", timestamp: "2025-05-15 20:18:07", status: 1 },
  { uid: 1101, user_id: "5", timestamp: "2025-05-16 09:13:33", status: 1 },
  { uid: 1102, user_id: "6", timestamp: "2025-05-16 09:14:00", status: 1 },
  { uid: 1103, user_id: "1", timestamp: "2025-05-16 09:24:54", status: 1 }
];


// ============================
// SEARCH FUNCTION
// ============================
document.getElementById("searchForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const course = document.getElementById("course").value;
  const batch = document.getElementById("batch").value;
  const name = document.getElementById("studentName").value.trim();
  const date = document.getElementById("attendanceDate").value;

  try {
    const students = await fetch(API_STUDENTS).then(res => res.json());

    // Free search: apply filter only if value is provided
    const filtered = students.filter(s => {
      let matches = true;

      if (course) matches = matches && s.course.id == course;
      if (batch) matches = matches && s.batch.id == batch;
      if (name) matches = matches && (s.user.first_name + " " + s.user.last_name).toLowerCase().includes(name.toLowerCase());

      return matches;
    });

    if (filtered.length === 0) {
      showEmptyState();
      return;
    }

    loadAttendanceHistory(filtered, date);

  } catch (err) {
    console.error("Search error:", err);
    showPageInfo("Error loading records.", "danger");
  }
});


// ============================
// LOAD ATTENDANCE HISTORY INTO TABLE
// ============================
function loadAttendanceHistory(students, filterDate = "") {
  const body = document.getElementById("tableBody");
  body.innerHTML = "";

  let recordCount = 0;

  // For each student, get all their attendance logs
  students.forEach((student) => {
    const studentLogs = attendanceLog.filter(a => a.user_id == student.attendance_id);

    // If date filter is provided, filter logs by that date
    let logsToDisplay = studentLogs;
    if (filterDate) {
      const formattedDate = filterDate.split('/').reverse().join('-'); // Convert DD/MM/YYYY to YYYY-MM-DD
      logsToDisplay = studentLogs.filter(a => a.timestamp.startsWith(formattedDate));
    }

    // Display each log entry as a row
    logsToDisplay.forEach((log) => {
      recordCount++;
      const statusText = log.status === 1 ? "Present" : "Left";
      const [date, time] = log.timestamp.split(" ");
      
      const row = document.createElement("tr");
      row.innerHTML = `
        <td class="text-center">${recordCount}</td>
        <td>${student.user.first_name} ${student.user.last_name}</td>
        <td class="text-center">${student.course.name}</td>
        <td class="text-center">${student.admission_number}</td>
        <td class="text-center">${student.batch.name}</td>
        <td class="text-center">${date}</td>
        <td class="text-center">${convert24to12(time)}</td>
        <td class="text-center">
          <span class="badge ${log.status === 1 ? 'bg-success' : 'bg-warning'}">${statusText}</span>
        </td>
      `;
      body.appendChild(row);
    });
  });

  if (recordCount === 0) {
    showEmptyState();
    return;
  }

  document.getElementById("emptyState").style.display = "none";
  showPageInfo(`Attendance history loaded successfully. (${recordCount} records)`, "success");
}


// ============================
// UI HELPERS
// ============================
function showEmptyState() {
  document.getElementById("tableBody").innerHTML = "";
  document.getElementById("emptyState").style.display = "block";
  showPageInfo("No attendance records found for the selected search filters.", "warning");
}

function showPageInfo(message, type) {
  const box = document.getElementById("pageInfo");
  box.className = `alert alert-${type} mb-4`;
  box.textContent = message;
}

function convert24to12(time24) {
  // time24 format: "14:30:45"
  const [hours, minutes, seconds] = time24.split(':');
  let hours12 = parseInt(hours);
  const ampm = hours12 >= 12 ? 'PM' : 'AM';
  
  if (hours12 > 12) {
    hours12 -= 12;
  } else if (hours12 === 0) {
    hours12 = 12;
  }
  
  return `${String(hours12).padStart(2, '0')}:${minutes}:${seconds} ${ampm}`;
}