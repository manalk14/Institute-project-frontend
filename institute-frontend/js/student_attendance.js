import { API_BASE_URL } from "./config.js";
// Load Header
fetch("../frontend/Header.html")
    .then(response => response.text())
    .then(html => {
        document.getElementById("nav-condainer").innerHTML = html;

        const navbar = document.getElementById("mainNavbar");
        window.addEventListener("scroll", () => {
            if (window.scrollY > 50) {
                navbar.classList.add("navbar-scrolled");
            } else {
                navbar.classList.remove("navbar-scrolled");
            }
        });
    });

function formatDate(dateStr) {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB"); // dd/mm/yyyy
}


// API URL
const API_URL = `${API_BASE_URL}/attendance/attendance_record/`;

// DOM elements
const tbody = document.getElementById("attendanceBody");
const noAttendanceMsg = document.getElementById("noAttendanceMessage");

const totalEl = document.getElementById("totalClasses");
const presentEl = document.getElementById("presentCount");
const absentEl = document.getElementById("absentCount");
const lateEl = document.getElementById("lateCount");
const excusedEl = document.getElementById("excusedCount");

const percentEl = document.getElementById("attendancePercent");
const percentBar = document.getElementById("percentBar");

// Chart variable
let attendanceChart;


// Convert boolean to readable status
function getStatus(record) {
    if (record.present === true) return "Present";
    if (record.present === false && record.remark === "late") return "Late";
    if (record.present === false && record.remark === "excused") return "Excused";
    return "Absent";
}


// Badge color classes
function badgeColor(status) {
    if (status === "Present") return "text-success";
    if (status === "Absent") return "text-danger";
    if (status === "Late") return "text-warning";
    if (status === "Excused") return "text-primary";
    return "";
}


// Fetch attendance data
async function loadAttendance() {
    try {
        const response = await fetch(API_URL);
        const records = await response.json();

        if (!Array.isArray(records) || records.length === 0) {
            noAttendanceMsg.style.display = "block";
            return;
        }

        noAttendanceMsg.style.display = "none";

        let present = 0, absent = 0, late = 0, excused = 0;

        // Fill table
        records.forEach(r => {
            const status = getStatus(r);

            if (status === "Present") present++;
            else if (status === "Absent") absent++;
            else if (status === "Late") late++;
            else if (status === "Excused") excused++;

            let tr = document.createElement("tr");

            tr.innerHTML = `
                <td>${formatDate(r.session.date) || "-"}</td>
                <td>${r.session.batch.course.name || "Course N/A"}</td>
                <td class="${badgeColor(status)} fw-bold">${status}</td>
            `;

            tbody.appendChild(tr);
        });

        // TOTAL
        const total = present + absent + late + excused;

        totalEl.textContent = total;
        presentEl.textContent = present;
        absentEl.textContent = absent;
        lateEl.textContent = late;
        excusedEl.textContent = excused;

        // Percentage
        const percent = ((present / total) * 100).toFixed(1);
        percentEl.textContent = percent + "%";
        percentBar.style.width = percent + "%";

        // Draw chart
        generateChart(present, absent, late, excused);

    } catch (error) {
        console.log("API Error:", error);
        noAttendanceMsg.style.display = "block";
    }
}


// Chart.js
function generateChart(present, absent, late, excused) {
    const ctx = document.getElementById("attendanceChart");

    if (attendanceChart) attendanceChart.destroy();

    attendanceChart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Present", "Absent", "Late", "Excused"],
            datasets: [{
                data: [present, absent, late, excused],
                backgroundColor: [
                    "rgba(46,204,113,0.7)",
                    "rgba(231,76,60,0.7)",
                    "rgba(243,156,18,0.7)",
                    "rgba(52,152,219,0.7)"
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "right" }
            }
        }
    });
}


// Initialize
loadAttendance();
