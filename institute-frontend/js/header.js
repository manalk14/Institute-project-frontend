// import { API_BASE_URL } from "./config.js";
fetch("../frontend/Header.html")
  .then(response => response.text())
  .then(html => {
    document.getElementById("nav-condainer").innerHTML = html;

    // IMPORTANT: navbar exists ONLY after this
    const navbar = document.getElementById("mainNavbar");

    window.addEventListener("scroll", () => {
      if (window.scrollY > 50) {
        navbar.classList.add("navbar-scrolled");
      } else {
        navbar.classList.remove("navbar-scrolled");
      }
    });
  });

// GLOBAL logout handler (WORKS FOR DYNAMIC HTML)
document.addEventListener("click", function (e) {
  if (e.target && e.target.id === "logoutbtn") {
    e.preventDefault();

    console.log("Logout function called");

    // Clear storage
    localStorage.clear();
    sessionStorage.clear();

    // Close modal
    const modalEl = document.getElementById("logoutModal");
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();

    // Redirect
    setTimeout(() => {
      window.location.href = "./Login.html";
    }, 150);
  }
});

function submituseridleaveapplication() {
  const user_id = localStorage.getItem("user_id");
  console.log("sending:", user_id);

  fetch(`http://192.168.20.121:5000/requests/`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${localStorage.getItem("access")}`,
      "Content-Type": "application/json"
    }
  })
    .then(res => res.json())
    .then(data => console.log("Response:", data))
    .catch(err => console.error(err));

}

document.querySelectorAll('.dropdown-submenu').forEach(function (submenu) {
    submenu.addEventListener('mouseenter', function () {
        let menu = submenu.querySelector('.dropdown-menu');
        if (menu) menu.classList.add('show');
    });

    submenu.addEventListener('mouseleave', function () {
        let menu = submenu.querySelector('.dropdown-menu');
        if (menu) menu.classList.remove('show');
    });
});