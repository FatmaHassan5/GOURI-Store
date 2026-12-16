
/* =========================================
   GOURI - Authentication & Theme
   Connected to Node.js / Express / MongoDB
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
    const themeButton = document.getElementById("themeToggle");


    // -------------------------------------
    // 2. API Configuration
    // -------------------------------------

    //const API_URL = "/api/auth";
    const API_URL = "http://localhost:5000/api/auth";

    // -------------------------------------
    // 3. Switch Login / Register Tabs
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

    loginTab.addEventListener("click", () => showPanel("login"));
    registerTab.addEventListener("click", () => showPanel("register"));


    // -------------------------------------
    // 4. Show / Hide Password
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
    // 5. Helper Functions
    // -------------------------------------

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

    // Read API error messages safely
    async function readResponse(response) {

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.message || data.error || "Something went wrong."
            );
        }

        return data;
    }

    // Save the login session
    function saveSession(data, rememberMe = true) {

        const storage = rememberMe ? localStorage : sessionStorage;
        const otherStorage = rememberMe ? sessionStorage : localStorage;

        const session = {
            token: data.token,
            user: {
                id: data.user.id,
                name: data.user.name,
                email: data.user.email
            },
            loggedIn: true
        };

        // Remove any old session from the other storage
        otherStorage.removeItem("gouri_auth");
        storage.setItem("gouri_auth", JSON.stringify(session));
    }


    // Get the currently saved user session
    function getSavedSession() {
        const session =
            localStorage.getItem("gouri_auth") ||
            sessionStorage.getItem("gouri_auth");

        if (!session) {
            return null;
        }

        try {
            return JSON.parse(session);
        } catch (error) {
            console.error("Invalid saved session:", error);
            return null;
        }
    }


    // Redirect after successful authentication
    function continueToCheckout() {

        const params = new URLSearchParams(location.search);
        const redirect = params.get("redirect");
        const from = params.get("from") || "";

        // only allow a page inside this site (no http:, no //)
        const safeFrom = /^\.\.\/[\w\-\/]+\.html(\?[\w\-=&%.]*)?$/.test(from) ? from : "";

        let destination = "../home/index.html";
        if (redirect === "checkout") destination = "../checkout/checkout.html";
        else if (redirect === "back" && safeFrom) destination = safeFrom;

        // The manager always goes to the Manage page
        if (window.GouriAuth.isManager()) destination = "../manage/manage.html";

        showMessage("loginMessage", "Welcome! Redirecting...", true);

        setTimeout(() => {
            window.location.href = destination;
        }, 800);
    }

    // Explain why the visitor was sent here
    if (new URLSearchParams(location.search).get("need") === "login") {
        showMessage("loginMessage", "Please log in or create an account to use the cart, wishlist and reviews.");
    }

    const need = new URLSearchParams(location.search).get("need");
    if (need === "customer") {
        showMessage("loginMessage", "Please sign in with a customer account.");
    }
    if (need === "manager") {
        showMessage("loginMessage", "Please sign in with the manager account to open the Manage page.");
    }

    // Back button (top bar)
    const backBtn = document.getElementById("backBtn");
    if (backBtn) {
        backBtn.addEventListener("click", () => {
            if (document.referrer && history.length > 1) history.back();
            else location.href = "../home/index.html";
        });
    }

    // Prevent multiple submissions
    function setFormLoading(form, loading) {

        const button = form.querySelector('[type="submit"]');

        if (!button) return;

        button.disabled = loading;
    }


    // -------------------------------------
    // 6. Register Form - Backend API
    // -------------------------------------

    registerForm.addEventListener("submit", async event => {

        event.preventDefault();

        clearErrors(registerForm);

        const name = document.getElementById("registerName").value.trim();

        const email = document.getElementById("registerEmail")
            .value.trim().toLowerCase();

        const phone = document.getElementById("registerPhone").value.trim();

        const password = document.getElementById("registerPassword").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const acceptTerms =
            document.getElementById("acceptTerms").checked;

        let hasError = false;

        if (name.length < 3) {
            showError("registerNameError", "Please enter your full name.");
            hasError = true;
        }

        if (!validEmail(email)) {
            showError("registerEmailError", "Please enter a valid email address.");
            hasError = true;
        }

        const phoneDigits = phone.replace(/\D/g, "");

        if (phoneDigits.length < 10 || phoneDigits.length > 15) {
            showError("registerPhoneError", "Please enter a valid phone number.");
            hasError = true;
        }

        if (password.length < 8) {
            showError("registerPasswordError", "Password must be at least 8 characters.");
            hasError = true;
        }

        if (confirmPassword !== password) {
            showError("confirmPasswordError", "Passwords do not match.");
            hasError = true;
        }

        if (!acceptTerms) {
            showMessage("registerMessage", "Please accept the Terms & Conditions.");
            hasError = true;
        }

        if (hasError) return;

        setFormLoading(registerForm, true);

        try {

            // Create account in MongoDB
 
            const registerResponse = await fetch(`${API_URL}/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    phone,
                    password
                })
            });


            const registerData = await readResponse(registerResponse);

            showMessage(
                "registerMessage",
                registerData.message || "Account created successfully!",
                true
            );

            // Automatically log in after registration
            const loginResponse = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            });

            const loginData = await readResponse(loginResponse);

            if (!loginData.token || !loginData.user) {
                throw new Error("Account created, but automatic login failed. Please log in.");
            }

            // Keep the existing Remember Me behavior
            const rememberMe = document.getElementById("rememberMe").checked;

            saveSession(loginData, rememberMe);

            showMessage(
                "registerMessage",
                "Your GOURI account has been created successfully!",
                true
            );

            setTimeout(() => {
                continueToCheckout();
            }, 1000);

        } catch (error) {

            if (error.message.toLowerCase().includes("email")) {
                showError("registerEmailError", error.message);
            } else {
                showMessage("registerMessage", error.message);
            }

        } finally {

            setFormLoading(registerForm, false);
        }
    });


    // -------------------------------------
    // 8. Forgot Password
    // -------------------------------------

    // Reuses the sign-in form: adds a phone field and turns "password" into "new password"
    let resetMode = false;

    const passwordInput = document.getElementById("loginPassword");
    const passwordGroup = passwordInput.closest(".form-group");
    const passwordLabel = passwordGroup.querySelector("label");
    const submitButton = loginForm.querySelector('[type="submit"]');
    const submitHTML = submitButton.innerHTML;
    const rememberRow = loginForm.querySelector(".remember-row");

    const phoneGroup = document.createElement("div");
    phoneGroup.className = "form-group";
    phoneGroup.innerHTML = `
        <label for="resetPhone">PHONE NUMBER</label>
        <div class="input-wrapper">
            <input type="tel" id="resetPhone" placeholder="The phone number you registered with" autocomplete="tel">
        </div>`;

    function setResetMode(on) {
        resetMode = on;
        clearErrors(loginForm);
        passwordInput.value = "";

        if (on) passwordGroup.before(phoneGroup);
        else phoneGroup.remove();

        passwordLabel.textContent = on ? "NEW PASSWORD" : "PASSWORD";
        passwordInput.placeholder = on ? "At least 8 characters" : "Enter your password";
        forgotPasswordBtn.textContent = on ? "Back to Sign In" : "Forgot Password?";
        submitButton.innerHTML = on ? "RESET PASSWORD" : submitHTML;
        rememberRow.style.display = on ? "none" : "";
    }

    forgotPasswordBtn.addEventListener("click", () => setResetMode(!resetMode));

    // Runs before the normal sign-in handler while in reset mode
    loginForm.addEventListener("submit", async event => {

        if (!resetMode) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        clearErrors(loginForm);

        const email = document.getElementById("loginEmail")
            .value.trim().toLowerCase();
        const phone = document.getElementById("resetPhone").value.trim();
        const password = passwordInput.value;

        if (!validEmail(email) || !phone || password.length < 8) {
            showMessage(
                "loginMessage",
                "Enter your email, phone number and a new password (8+ characters)."
            );
            return;
        }

        setFormLoading(loginForm, true);

        try {

            const response = await fetch(`${API_URL}/reset-password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, phone, password })
            });

            const data = await readResponse(response);

            setResetMode(false);
            showMessage("loginMessage", data.message, true);

        } catch (error) {

            showMessage("loginMessage", error.message);

        } finally {

            setFormLoading(loginForm, false);
        }
    }, true);


    
    // -------------------------------------
    // 7. Login Form - Backend API
    // -------------------------------------

    loginForm.addEventListener("submit", async event => {

        event.preventDefault();

        clearErrors(loginForm);

        const email = document.getElementById("loginEmail")
            .value.trim().toLowerCase();

        const password = document.getElementById("loginPassword").value;

        const rememberMe = document.getElementById("rememberMe").checked;

        let hasError = false;

        if (!validEmail(email)) {
            showError("loginEmailError", "Please enter a valid email address.");
            hasError = true;
        }

        if (!password) {
            showError("loginPasswordError", "Please enter your password.");
            hasError = true;
        }

        if (hasError) return;

        setFormLoading(loginForm, true);

        try {

            const response = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            });

            const data = await readResponse(response);

            if (!data.token || !data.user) {
                throw new Error("Invalid login response from server.");
            }

            saveSession(data, rememberMe);

            continueToCheckout();

        } catch (error) {

            showMessage("loginMessage", error.message);

        } finally {

            setFormLoading(loginForm, false);
        }
    });


    // -------------------------------------
    // 10. Dark / Light Mode
    // -------------------------------------

    function applyTheme(theme) {

        document.documentElement.setAttribute("data-theme", theme);

        if (!themeButton) return;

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

    if (themeButton) {

        themeButton.addEventListener("click", () => {

            const currentTheme =
                document.documentElement.getAttribute("data-theme");

            const newTheme =
                currentTheme === "dark" ? "light" : "dark";

            localStorage.setItem("gouri_theme", newTheme);

            applyTheme(newTheme);
        });
    }


    // -------------------------------------
    // 11. Initial Page State
    // -------------------------------------

    showPanel("login");
    const savedSession = getSavedSession();

console.log("Saved Session:", savedSession);

});
