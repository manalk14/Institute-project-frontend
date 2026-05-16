import { API_BASE_URL } from "./config.js";

// ================================
// Load Notifications from API
// ================================
const NOTIFICATION_API = `${API_BASE_URL}/notification/`;

document.addEventListener("DOMContentLoaded", () => {
    loadNotifications();
});

function loadNotifications() {
    const list = document.getElementById("notificationList");
    const loadingRow = document.getElementById("loadingNotifications");

    fetch(NOTIFICATION_API)
        .then(res => res.json())
        .then(data => {
            list.innerHTML = ""; // clear previous items

            if (data.length === 0) {
                list.innerHTML = `
                    <li class="list-group-item text-center py-3">
                        No notifications available
                    </li>
                `;
                return;
            }

            data.forEach(item => {
                const li = document.createElement("li");
                li.className = "list-group-item";

                li.innerHTML = `
                    <strong>${item.title}</strong><br>
                    <span style="font-size: 0.9rem;">${item.message}</span><br>
                    <span style="font-size: 0.8rem; color: gray;">${formatDate(item.created_at)}</span>
                `;

                list.appendChild(li);
            });
        })
        .catch(err => {
            console.error("Error fetching notifications:", err);
            list.innerHTML = `
                <li class="list-group-item text-danger text-center py-3">
                    Failed to load notifications
                </li>
            `;
        });
}

// Convert timestamp to clean readable format
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString(); // Example: Jan 27, 2026, 3:21 PM
}
