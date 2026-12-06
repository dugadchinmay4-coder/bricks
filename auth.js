const loginTab = document.getElementById("loginTab");
const registerTab = document.getElementById("registerTab");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const authStatus = document.getElementById("authStatus");

function showStatus(message, type = "") {
    authStatus.textContent = message;
    authStatus.className = `auth-status ${type}`;
}

function switchTab(mode) {
    const isLogin = mode === "login";
    loginForm.hidden = !isLogin;
    registerForm.hidden = isLogin;
    loginTab.classList.toggle("active", isLogin);
    registerTab.classList.toggle("active", !isLogin);
    loginTab.setAttribute("aria-selected", String(isLogin));
    registerTab.setAttribute("aria-selected", String(!isLogin));
    showStatus("");
}

async function requestAccount(url, data) {
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Please try again.");
    return result;
}

loginTab.addEventListener("click", () => switchTab("login"));
registerTab.addEventListener("click", () => switchTab("register"));

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
        const result = await requestAccount("/api/auth/login", {
            email: document.getElementById("loginEmail").value.trim(),
            password: document.getElementById("loginPassword").value
        });
        showStatus(`${result.message} Redirecting...`, "success");
        window.setTimeout(() => window.location.assign("/"), 500);
    } catch (error) {
        showStatus(error.message, "error");
    }
});

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = document.getElementById("registerPassword").value;
    if (password !== document.getElementById("confirmPassword").value) {
        showStatus("The passwords do not match.", "error");
        return;
    }
    try {
        const result = await requestAccount("/api/auth/register", {
            name: document.getElementById("registerName").value.trim(),
            email: document.getElementById("registerEmail").value.trim(),
            password
        });
        showStatus(`${result.message} Redirecting...`, "success");
        window.setTimeout(() => window.location.assign("/"), 500);
    } catch (error) {
        showStatus(error.message, "error");
    }
});
