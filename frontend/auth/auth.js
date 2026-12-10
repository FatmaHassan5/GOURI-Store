
/* =========================================
   GOURI - Authentication & Theme
   Frontend demo using Local Storage
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // -------------------------------------
    // 1. Get HTML Elements
    // -------------------------------------

    const loginTab = document.getElementById("loginTab");
    const registerTab = document.getElementById("registerTab");

    const loginPanel = document.getElementById("loginPanel");
    const registerPanel = document.getElementById("registerPanel");

    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");

    const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");

    const googleAuth = document.getElementById("googleAuth");
    const appleAuth = document.getElementById("appleAuth");


    // -------------------------------------
    // 2. Switch Login / Register Tabs
    // -------------------------------------

    function showPanel(panel) {

        const isLogin = panel === "login";

        loginPanel.hidden = !isLogin;
        registerPanel.hidden = isLogin;

        loginPanel.style.display = isLogin ? "block" : "none";
        registerPanel.style.display = isLogin ? "none" : "block";

        loginTab.classList.toggle("active", isLogin);
        registerTab.classList.toggle("active", !isLogin);

        loginTab.setAttribute("aria-selected", isLogin);
        registerTab.setAttribute("aria-selected", !isLogin);

    }

    loginTab.addEventListener("click", () => {
        showPanel("login");
    });

    registerTab.addEventListener("click", () => {
        showPanel("register");
    });


    // -------------------------------------
    // 3. Show / Hide Password
    // -------------------------------------

    const eyeIcon = `
        <svg xmlns="http://www.w3.org/2000/svg"
            width="19" height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/>
            <circle cx="12" cy="12" r="3"/>
        </svg>
    `;

    const eyeOffIcon = `
        <svg xmlns="http://www.w3.org/2000/svg"
            width="19" height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round">
            <path d="M3 3l18 18"/>
            <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/>
            <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a15 15 0 0 1-3.1 3.8"/>
            <path d="M6.6 6.6C3.7 8.5 2 12 2 12s3.6 7 10 7c1 0 2-.2 2.9-.5"/>
        </svg>
    `;

    document.querySelectorAll(".password-toggle").forEach(button => {

        const targetId = button.dataset.target;
        const passwordInput = document.getElementById(targetId);

        if (!passwordInput) return;

        button.innerHTML = eyeOffIcon;

        button.addEventListener("click", () => {

            const isHidden = passwordInput.type === "password";

            passwordInput.type = isHidden ? "text" : "password";

            button.innerHTML = isHidden ? eyeIcon : eyeOffIcon;

            button.setAttribute(
                "aria-label",
                isHidden ? "Hide password" : "Show password"
            );

        });

    });


    // -------------------------------------
    // 4. Helper Functions
    // -------------------------------------

    function getUsers() {

        return JSON.parse(
            localStorage.getItem("gouri_users") || "[]"
        );

    }

    function saveUsers(users) {

        localStorage.setItem(
            "gouri_users",
            JSON.stringify(users)
        );

    }

    function showMessage(elementId, message, success = false) {

        const element = document.getElementById(elementId);

        if (!element) return;

        element.textContent = message;

        element.style.color = success ? "#52765A" : "#B64B5B";

    }

    function clearErrors(form) {

        form.querySelectorAll(".error-message").forEach(error => {
            error.textContent = "";
        });

        form.querySelectorAll(".form-message").forEach(message => {
            message.textContent = "";
        });

    }

    function showError(elementId, message) {

        const element = document.getElementById(elementId);

        if (element) {
            element.textContent = message;
        }

    }

    function validEmail(email) {

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    }

    function continueToCheckout(user, rememberMe = true) {

        const session = {
            name: user.name,
            email: user.email,
            loggedIn: true
        };

        if (rememberMe) {

            localStorage.setItem(
                "gouri_current_user",
                JSON.stringify(session)
            );

            sessionStorage.removeItem("gouri_current_user");

        } else {

            sessionStorage.setItem(
                "gouri_current_user",
                JSON.stringify(session)
            );

            localStorage.removeItem("gouri_current_user");

        }

        showMessage(
            "loginMessage",
            "Welcome back! Redirecting to checkout...",
            true
        );

        setTimeout(() => {
            window.location.href = "../GOURI-checkout/checkout.html";
        }, 1000);

    }


    // -------------------------------------
    // 5. Register Form
    // -------------------------------------

    registerForm.addEventListener("submit", event => {

        event.preventDefault();

        clearErrors(registerForm);

        const name = document.getElementById("registerName").value.trim();

        const email = document.getElementById("registerEmail")
            .value.trim().toLowerCase();

        const phone = document.getElementById("registerPhone").value.trim();

        const password = document.getElementById("registerPassword").value;

        const confirmPassword = document.getElementById("confirmPassword").value;

        const acceptTerms = document.getElementById("acceptTerms").checked;

        let hasError = false;

        if (name.length < 3) {

            showError("registerNameError", "Please enter your full name.");

            hasError = true;

        }

        if (!validEmail(email)) {

            showError(
                "registerEmailError",
                "Please enter a valid email address."
            );

            hasError = true;

        }

        const phoneDigits = phone.replace(/\D/g, "");

        if (phoneDigits.length < 10 || phoneDigits.length > 15) {

            showError(
                "registerPhoneError",
                "Please enter a valid phone number."
            );

            hasError = true;

        }

        if (password.length < 8) {

            showError(
                "registerPasswordError",
                "Password must be at least 8 characters."
            );

            hasError = true;

        }

        if (confirmPassword !== password) {

            showError(
                "confirmPasswordError",
                "Passwords do not match."
            );

            hasError = true;

        }

        if (!acceptTerms) {

            showMessage(
                "registerMessage",
                "Please accept the Terms & Conditions."
            );

            hasError = true;

        }

        if (hasError) return;

        const users = getUsers();

        const existingUser = users.find(user => user.email === email);

        if (existingUser) {

            showError(
                "registerEmailError",
                "An account with this email already exists."
            );

            return;

        }

        const newUser = {
            name: name,
            email: email,
            phone: phone,
            password: password
        };

        users.push(newUser);

        saveUsers(users);

        showMessage(
            "registerMessage",
            "Your GOURI account has been created successfully!",
            true
        );

        continueToCheckout(newUser);

    });


    // -------------------------------------
    // 6. Login Form
    // -------------------------------------

    loginForm.addEventListener("submit", event => {

        event.preventDefault();

        clearErrors(loginForm);

        const email = document.getElementById("loginEmail")
            .value.trim().toLowerCase();

        const password = document.getElementById("loginPassword").value;

        const rememberMe = document.getElementById("rememberMe").checked;

        let hasError = false;

        if (!validEmail(email)) {

            showError(
                "loginEmailError",
                "Please enter a valid email address."
            );

            hasError = true;

        }

        if (!password) {

            showError(
                "loginPasswordError",
                "Please enter your password."
            );

            hasError = true;

        }

        if (hasError) return;

        const users = getUsers();

        const user = users.find(
            item => item.email === email && item.password === password
        );

        if (!user) {

            showMessage(
                "loginMessage",
                "Incorrect email or password. Please try again."
            );

            return;

        }

        continueToCheckout(user, rememberMe);

    });


    // -------------------------------------
    // 7. Forgot Password
    // -------------------------------------

    forgotPasswordBtn.addEventListener("click", () => {

        const email = document.getElementById("loginEmail")
            .value.trim().toLowerCase();

        if (!validEmail(email)) {

            showMessage(
                "loginMessage",
                "Please enter your email address first."
            );

            return;

        }

        const userExists = getUsers().some(
            user => user.email === email
        );

        if (userExists) {

            alert(
                "Your account was found!\n\n" +
                "Password reset is a demo feature and requires a backend to send a real reset email."
            );

        } else {

            showMessage(
                "loginMessage",
                "No account was found with this email address."
            );

        }

    });


    // -------------------------------------
    // 8. Social Login Demo
    // -------------------------------------

    googleAuth.addEventListener("click", () => {

        alert(
            "Google Authentication will be available when a backend is connected."
        );

    });

    appleAuth.addEventListener("click", () => {

        alert(
            "Apple Authentication will be available when a backend is connected."
        );

    });


    // -------------------------------------
    // 9. Dark / Light Mode
    // -------------------------------------

    const themeButton = document.createElement("button");

    themeButton.type = "button";
    themeButton.id = "themeToggle";

    themeButton.setAttribute("aria-label", "Switch theme");

    themeButton.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 24px;
        z-index: 9999;

        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;

        padding: 12px 18px;

        min-width: 100px;
        min-height: 54px;

        border: 2px solid #1c1c1c;
        border-radius: 40px;

        background: #ffffff;
        color: #1c1c1c;

        font-family: Manrope, sans-serif;
        font-size: 15px;
        font-weight: 600;

        cursor: pointer;

        box-shadow: 0 3px 12px rgba(0,0,0,0.15);
        transition: 0.25s ease;
    `;

    document.body.appendChild(themeButton);


    function applyTheme(theme) {

        document.documentElement.setAttribute("data-theme", theme);

        themeButton.innerHTML = theme === "dark"
            ? `
                <span aria-hidden="true">☀</span>
                <span>Light</span>
              `
            : `
                <span aria-hidden="true">☾</span>
                <span>Dark</span>
              `;

        themeButton.setAttribute(
            "aria-label",
            theme === "dark"
                ? "Switch to Light Mode"
                : "Switch to Dark Mode"
        );

        themeButton.title =
            theme === "dark"
                ? "Switch to Light Mode"
                : "Switch to Dark Mode";

    }


    const savedTheme = localStorage.getItem("gouri_theme") || "light";

    applyTheme(savedTheme);


    window.addEventListener("storage", event => {

        if (event.key === "gouri_theme" && event.newValue) {

            applyTheme(event.newValue);

        }

    });


    themeButton.addEventListener("click", () => {

        const currentTheme =
            document.documentElement.getAttribute("data-theme");

        const newTheme =
            currentTheme === "dark" ? "light" : "dark";

        localStorage.setItem("gouri_theme", newTheme);

        applyTheme(newTheme);

    });


    // -------------------------------------
    // 10. Initial Page State
    // -------------------------------------

    showPanel("login");

});
