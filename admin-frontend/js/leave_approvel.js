fetch("../frontend/Header.html")
  .then(response => response.text())
  .then(html => {
    document.getElementById("nav-container").innerHTML = html;

    const navbar = document.getElementById("mainNavbar");

    window.addEventListener("scroll", () => {
      if (window.scrollY > 50) {
        navbar.classList.add("navbar-scrolled");
      } else {
        navbar.classList.remove("navbar-scrolled");
      }
    });
  });



const API_URL = `${API_BASE_URL}/requests`;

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

// Helper to show/hide info messages
function showInfo(message, type = "info") {
    const pageInfo = document.getElementById("pageInfo");
    pageInfo.textContent = message;
    pageInfo.className = `alert alert-${type}`;
    pageInfo.style.display = "block";
    pageInfo.setAttribute("role", "alert");
}

function hideInfo() {
    const pageInfo = document.getElementById("pageInfo");
    pageInfo.style.display = "none";
}

// Helper to show errors
function showError(message) {
    showInfo(message, "danger");
}

function showSuccess(message) {
    showInfo(message, "success");
    // Auto-hide success messages after 5 seconds
    setTimeout(hideInfo, 5000);
}

// TOKEN HELPERS
// ============================================

function getAccessToken() {
    return localStorage.getItem("admin-access");
}

function getRefreshToken() {
    return localStorage.getItem("admin-refresh");
}

// Refresh token when expired
async function refreshToken() {
    const refresh = getRefreshToken();
    if (!refresh) return false;

    try {
        const response = await fetch(`${API_BASE_URL}/api/token/refresh/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh })
        });

        if (!response.ok) return false;

        const data = await response.json();
        localStorage.setItem("admin-access", data.access);
        return true;
    } catch (err) {
        console.error("Token refresh error:", err);
        return false;
    }
}

// Wrapper around fetch -> adds token + retry logic
async function authFetch(url, options = {}) {
    if (!options.headers) options.headers = {};

    options.headers["Authorization"] = "Bearer " + getAccessToken();
    options.headers["Content-Type"] = "application/json";
    options.headers["X-CSRFToken"] = getCookie('csrftoken');
    
    let response = await fetch(url, options);

    // token expired → refresh and retry
    if (response.status === 401) {
        const refreshed = await refreshToken();
        if (refreshed) {
            options.headers["Authorization"] = "Bearer " + getAccessToken();
            response = await fetch(url, options);
        }
    }
    return response;
}

// ============================================
// MAIN LOGIC
// ============================================

let leaveData = [];
let selectedLeaveID = null;

document.addEventListener("DOMContentLoaded", () => {
    fetchLeaveRequests();
    
    document.getElementById("searchInput").addEventListener("input", filterTable);
    document.getElementById("statusFilter").addEventListener("change", filterTable);
    document.getElementById("dateFilter").addEventListener("change", filterTable);
    document.getElementById("resetBtn").addEventListener("click", resetFilters);

    document.getElementById("approveBtn").addEventListener("click", () => updateStatus("APPROVED"));
    document.getElementById("rejectBtn").addEventListener("click", () => updateStatus("REJECTED"));
});

// Fetch all leave applications
async function fetchLeaveRequests() {
    const tbody = document.getElementById("leaveTableBody");
    showInfo("Loading applications...", "info");
    
    tbody.innerHTML = `
        <tr>
            <td colspan="9" class="text-center py-4">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
            </td>
        </tr>
    `;

    try {
        const res = await authFetch(API_URL + "/");

        if (!res.ok) {
            const errorMsg = res.status === 401 ? "Unauthorized - Please login again" : `Server error: ${res.status}`;
            showError(errorMsg);
            tbody.innerHTML = `<tr><td colspan="9" class="text-center text-danger py-4">${errorMsg}</td></tr>`;
            return;
        }

        leaveData = await res.json();
        
        // Hide info message after successful load
        hideInfo();
        
        renderTable(leaveData);
    } catch (error) {
        console.error("Fetch error:", error);
        showError("Failed to load data. Please try again.");
        tbody.innerHTML = `
            <tr><td colspan="9" class="text-center text-danger py-4">Failed to load data</td></tr>
        `;
    }
}

// Render the table
function renderTable(data) {
    const tbody = document.getElementById("leaveTableBody");

    if (data.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="9" class="text-center py-4 text-muted">No applications found</td></tr>
        `;
        return;
    }

    tbody.innerHTML = "";

    data.forEach((item, index) => {
        // Safely access nested properties
        const leaveTypeName = item.leave_type?.name || item.leave_type || "N/A";
        const employeeName = item.employee || "Unknown";
        const status = item.status || "PENDING";
        
        const row = document.createElement("tr");
        row.innerHTML = `
            <td class="text-center">${index + 1}</td>
            <td>${employeeName}</td>
            <td>${leaveTypeName}</td>
            <td class="text-center">${item.start_date}</td>
            <td class="text-center">${item.end_date}</td>
            <td>${item.reason}</td>
            <td class="text-center">${item.created_at.split("T")[0]}</td>
            <td class="text-center">
                <span class="badge 
                    ${status === "PENDING" ? "bg-warning" : ""} 
                    ${status === "APPROVED" ? "bg-success" : ""} 
                    ${status === "REJECTED" ? "bg-danger" : ""}">
                    ${status}
                </span>
            </td>
            <td class="text-center">
                <button class="btn btn-primary btn-sm" onclick="openActionModal(${item.id})">
                    Action
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Open modal
function openActionModal(id) {
    selectedLeaveID = id;

    const record = leaveData.find(x => x.id === id);
    
    if (!record) {
        showError("Record not found");
        return;
    }

    // Safely access nested properties
    const leaveTypeName = record.leave_type?.name || record.leave_type || "N/A";

    document.getElementById("modalStudentName").textContent = record.employee || "Unknown";
    document.getElementById("modalLeaveType").textContent = leaveTypeName;
    document.getElementById("modalDates").textContent = `${record.start_date} to ${record.end_date}`;
    document.getElementById("modalReason").value = record.reason || "";
    document.getElementById("modalCurrentStatus").textContent = record.status || "PENDING";

    // Clear previous remarks
    document.getElementById("actionRemarks").value = "";

    const modal = new bootstrap.Modal(document.getElementById("actionModal"));
    modal.show();
}

// Approve or Reject request
async function updateStatus(newStatus) {
    if (!selectedLeaveID) {
        showError("No leave application selected");
        return;
    }

    const url = `${API_URL}/${selectedLeaveID}/`;
    const remarks = document.getElementById("actionRemarks").value.trim();
    HTMLFormControlsCollection.log(url)
    // Show loading state
    const approveBtn = document.getElementById("approveBtn");
    const rejectBtn = document.getElementById("rejectBtn");
    const originalApproveText = approveBtn.innerHTML;
    const originalRejectText = rejectBtn.innerHTML;
    
    approveBtn.disabled = true;
    rejectBtn.disabled = true;
    approveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing...';
    try {
        const payload = {
            status: newStatus
        };

        // Include remarks if provided
        if (remarks) {
            payload.remarks = remarks;
        }

        const res = await authFetch(url, {
            method: "PATCH",
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const errorData = await res.text();
            throw new Error(`Server error: ${res.status} - ${errorData}`);
        }

        // Success
        showSuccess(`Leave application ${newStatus.toLowerCase()} successfully!`);
        bootstrap.Modal.getInstance(document.getElementById("actionModal")).hide();
        
        // Refresh the table
        await fetchLeaveRequests();
    } catch (error) {
        console.error("Update error:", error);
        showError(`Failed to update status: ${error.message}`);
    } finally {
        // Restore buttons
        approveBtn.disabled = false;
        rejectBtn.disabled = false;
        approveBtn.innerHTML = originalApproveText;
        rejectBtn.innerHTML = originalRejectText;
    }
}

// Filter table
function filterTable() {
    const search = document.getElementById("searchInput").value.toLowerCase();
    const status = document.getElementById("statusFilter").value;
    const date = document.getElementById("dateFilter").value;

    let filtered = leaveData;

    if (search) {
        filtered = filtered.filter(x =>
            String(x.employee).toLowerCase().includes(search)
        );
    }

    if (status) {
        filtered = filtered.filter(x => x.status === status);
    }

    if (date) {
        filtered = filtered.filter(x => x.start_date === date || x.end_date === date);
    }

    renderTable(filtered);
    
    // Hide info message when filtering
    hideInfo();
}

// Reset filters
function resetFilters() {
    document.getElementById("searchInput").value = "";
    document.getElementById("statusFilter").value = "";
    document.getElementById("dateFilter").value = "";

    renderTable(leaveData);
    hideInfo();
}

function showAlert(message, type = "info") {
    const pageInfo = document.getElementById("pageInfo");
    pageInfo.className = `alert alert-${type}`;
    pageInfo.textContent = message;
    pageInfo.style.display = "block";
}

function hideAlert() {
    const pageInfo = document.getElementById("pageInfo");
    pageInfo.style.display = "none";
    pageInfo.textContent = "";
}

hideAlert()