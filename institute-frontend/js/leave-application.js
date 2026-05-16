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

// GLOBAL leave data from API
let leaveRequests = [];
let leaveTypes = [];

// Load on page start
document.addEventListener('DOMContentLoaded', function () {
    loadLeaveTypes();  // FIXED: this must load first

    const today = new Date().toISOString().split('T')[0];
    document.getElementById('fromDate').min = today;
    document.getElementById('toDate').min = today;

    document.getElementById('fromDate').addEventListener('change', function () {
        document.getElementById('toDate').min = this.value;
    });

    document.getElementById('leaveForm').addEventListener('submit', handleSubmit);
});


// Load Leave Types First
async function loadLeaveTypes() {
    try {
        const response = await fetch(`${API_BASE_URL}/types/`);
        if (!response.ok) throw new Error("Error loading leave types");

        leaveTypes = await response.json();
        console.log("Loaded Leave Types:", leaveTypes);

        const leaveTypeSelect = document.getElementById('leaveType');
        leaveTypeSelect.innerHTML = "";

        leaveTypes.forEach(type => {
            const option = document.createElement('option');
            option.value = type.id;          // id field from API
            option.textContent = type.name;  // name field from API
            leaveTypeSelect.appendChild(option);
        });

        loadLeaveRequests(); // Load leave history AFTER types are ready
    } catch (error) {
        console.error("Failed to load leave types:", error);
    }
}


// Convert API type ID to name
function getLeaveTypeName(typeId) {
    const found = leaveTypes.find(t => t.id === typeId);
    console.log('u')
    console.log(found)
    return found ? found.name : "Unknown";
}


// Load Leave Requests
async function loadLeaveRequests() {
    try {
        const user_id = localStorage.getItem("user_id");

        const response = await fetch(`${API_BASE_URL}/requests/`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${localStorage.getItem("access")}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log("Response:", data);

        leaveRequests = data;
        renderLeaveTable();
    } catch (error) {
        console.error("Error loading leave requests:", error);
    }
}


// Submit Leave Form
async function handleSubmit(e) {
    e.preventDefault();

    const leaveType = document.getElementById('leaveType').value;
    const fromDate = document.getElementById('fromDate').value;
    const toDate = document.getElementById('toDate').value;
    const reason = document.getElementById('reason').value;

    if (new Date(toDate) < new Date(fromDate)) {
        alert('To Date must be after From Date');
        return;
    }

    // FIX: Match API structure exactly
    const formData = {
        start_date: fromDate,
        end_date: toDate,
        reason: reason,
        leave_type: leaveType
    };

    try {
        const response = await fetch(`${API_BASE_URL}/requests/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("access")}`
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const err = await response.json();
            console.log(err);
            alert("Error submitting leave request");
            return;
        }

        alert("Leave application submitted successfully!");
        loadLeaveRequests(); 

        document.getElementById('leaveForm').reset();
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('fromDate').min = today;
        document.getElementById('toDate').min = today;

    } catch (error) {
        console.error("Submit error:", error);
    }
}



function formatDate(dateStr) {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB"); // dd/mm/yyyy
}


// Render Leave Table
function renderLeaveTable() {
    const tableBody = document.getElementById('leaveTableBody');
    const noLeaveMessage = document.getElementById('noLeaveMessage');

    tableBody.innerHTML = '';

    if (leaveRequests.length === 0) {
        noLeaveMessage.style.display = 'block';
        return;
    }

    noLeaveMessage.style.display = 'none';
    console.log(leaveRequests)
    leaveRequests.forEach((request) => {
        console.log(request.start_date)
        const row = document.createElement('tr');
        row.classList.add('fade-in');

        let statusClass = 'status-pending';
        let statusText = 'Pending';

        if (request.status === 'APPROVED') {
            statusClass = 'status-approved';
            statusText = 'Approved';
        } else if (request.status === 'REJECTED') {
            statusClass = 'status-rejected';
            statusText = 'Rejected';
        }

        row.innerHTML = `
            <td>${request.id}</td>
            <td>${getLeaveTypeName(request.leave_type)}</td>
            <td>${request.reason}</td>
            <td>${formatDate(request.start_date)}</td>
            <td>${formatDate(request.end_date)}</td>

            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        `;

        tableBody.appendChild(row);
    });
}
