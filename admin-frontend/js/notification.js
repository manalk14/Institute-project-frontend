import { API_BASE_URL } from "./config.js";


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


const API_URL = `${API_BASE_URL}/notification/`;

// Load notifications on page load
document.addEventListener("DOMContentLoaded", () => {
    loadNotifications();
});

// Fetch All Notifications
function loadNotifications() {
    fetch(API_URL)
        .then(res => res.json())
        .then(data => {
            renderTable(data);
        })
        .catch(err => console.error("Error:", err));
}

function renderTable(list) {
    const body = document.getElementById("notificationTableBody");
    body.innerHTML = "";

    if (list.length === 0) {
        body.innerHTML = `
            <tr><td colspan="3" class="text-center py-3">No notifications found</td></tr>
        `;
        return;
    }

    list.forEach(item => {
        body.innerHTML += `
            <tr>
                <td>${item.title}</td>
                <td>${item.message}</td>
                <td class="text-center">
                    <button class="btn btn-sm btn-danger" onclick="deleteNotification(${item.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

// Submit Notification
document.getElementById("notificationForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const formLoader = document.getElementById("formLoader");
    const saveBtnText = document.getElementById("saveBtnText");
    formLoader.classList.remove("d-none");
    saveBtnText.textContent = "Saving...";

    const title = document.getElementById("title").value;
    const message = document.getElementById("message").value;

    fetch(API_URL, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            title: title,
            message: message,
        }),
    })
        .then(res => res.json())
        .then(() => {
            formLoader.classList.add("d-none");
            saveBtnText.textContent = "Save";
            loadNotifications();
            document.getElementById("notificationForm").reset();
            bootstrap.Modal.getInstance(document.getElementById("notificationModal")).hide();
        })
        .catch(err => console.error(err));
});

// Delete Notification
function deleteNotification(id) {
    fetch(API_URL + id + "/", { method: "DELETE" })
        .then(() => loadNotifications());
}
