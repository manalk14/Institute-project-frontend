import { API_BASE_URL } from "./config.js";

document.addEventListener("DOMContentLoaded", () => {

    const loginSection = document.getElementById("loginSection");
    const forgotEmailSection = document.getElementById("forgotEmailSection");
    const emailSentSection = document.getElementById("emailSentSection");

    const loginForm = document.getElementById("loginForm");

    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");

    const fpEmailInput = document.getElementById("fpEmail");

    const forgotBtn = document.getElementById("forgotBtn");
    const sendResetEmailBtn = document.getElementById("sendResetEmailBtn");
    const cancelEmailBtn = document.getElementById("cancelEmailBtn");
    const backToLoginBtn = document.getElementById("backToLoginBtn");

    const errorMsg = document.getElementById("errorMsg");

    const togglePassword = document.getElementById("togglePassword");
    const eyeIcon = document.getElementById("eyeIcon");

    function isValidEmail(email) {
        return /\S+@\S+\.\S+/.test(email);
    }

    function showSection(show, hide1, hide2 = null) {
        show.classList.remove("d-none");
        hide1.classList.add("d-none");
        if (hide2) hide2.classList.add("d-none");
    }

    togglePassword.addEventListener("click", () => {
        const type = passwordInput.type === "password" ? "text" : "password";
        passwordInput.type = type;
        eyeIcon.classList.toggle("bi-eye-fill");
        eyeIcon.classList.toggle("bi-eye-slash-fill");
    });

    // LOGIN HANDLER
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();

        errorMsg.classList.add("d-none");

        try {
            const response = await fetch(`${API_BASE_URL}/api/admin-login/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const data = await response.json();

            if (response.ok) {

                // Store tokens
                localStorage.setItem("admin-access", data.access);
                localStorage.setItem("admin-refresh", data.refresh);

                // Store user info
                localStorage.setItem("admin-username", data.user.username);
                localStorage.setItem("admin-email", data.user.email);
                localStorage.setItem("admin-type", data.user.type);

                window.location.href = "dashboard.html";
            } else {
                errorMsg.classList.remove("d-none");
            }

        } catch (error) {
            console.error(error);
            errorMsg.classList.remove("d-none");
        }
    });

    // FORGOT PASSWORD
    forgotBtn.addEventListener("click", (e) => {
        e.preventDefault();
        fpEmailInput.value = emailInput.value.trim();
        showSection(forgotEmailSection, loginSection, emailSentSection);
    });

    cancelEmailBtn.addEventListener("click", () => {
        showSection(loginSection, forgotEmailSection, emailSentSection);
    });

    sendResetEmailBtn.addEventListener("click", async () => {
        const email = fpEmailInput.value.trim();

        if (!isValidEmail(email)) {
            alert("Please enter a valid email address");
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/forgot-password/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (response.ok) {
                showSection(emailSentSection, forgotEmailSection, loginSection);
            } else {
                alert(data.message || "Unable to send reset email");
            }

        } catch (error) {
            console.error(error);
            alert("Server error. Please try again.");
        }
    });

    backToLoginBtn.addEventListener("click", () => {
        showSection(loginSection, forgotEmailSection, emailSentSection);
    });

});
