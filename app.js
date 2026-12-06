const recipientEmail = "sachinbhandari14.sb@gmail.com";
const whatsappNumber = "919226341994";
const contactForm = document.getElementById("contactForm");
const accountNav = document.getElementById("accountNav");
const logoutNav = document.getElementById("logoutNav");
const logoutButton = document.getElementById("logoutButton");
const chatToggle = document.getElementById("chatToggle");
const chatPanel = document.getElementById("chatPanel");
const chatClose = document.getElementById("chatClose");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const chatNotice = document.getElementById("chatNotice");
let signedIn = false;
const chatHistory = [];

function contactValues() {
    return {
        name: document.getElementById("name").value.trim(),
        email: document.getElementById("email").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        message: document.getElementById("message").value.trim()
    };
}

function validContact(data) {
    return data.name && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) && /^\d{10}$/.test(data.phone) && data.message.length >= 10;
}

function setContactStatus(message, type = "") {
    const status = document.getElementById("formStatus");
    status.textContent = message;
    status.className = `form-status ${type}`;
}

async function saveInquiry(data) {
    const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Could not save your inquiry.");
    return result;
}

contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const data = contactValues();
    if (!validContact(data)) {
        setContactStatus("Please enter a valid name, email, 10-digit number and message of at least 10 characters.", "error");
        return;
    }
    const button = contactForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
        const result = await saveInquiry(data);
        const body = `Hello Shree R.C. Bhandari Bricks,\n\nName: ${data.name}\nEmail: ${data.email}\nMobile: ${data.phone}\nRequirement: ${data.message}`;
        const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(body)}`;
        window.open(whatsappUrl, "_blank", "noopener");
        const emailUrl = `mailto:${recipientEmail}?subject=${encodeURIComponent("Website inquiry from " + data.name)}&body=${encodeURIComponent(body)}`;
        const emailLink = document.createElement("a");
        emailLink.href = emailUrl;
        emailLink.textContent = "Email us instead";
        emailLink.className = "contact-email-link";
        setContactStatus(result.emailed ? "Your inquiry was emailed and WhatsApp is opening." : "Your inquiry was saved. WhatsApp is opening; you can also email us.", "success");
        document.querySelector(".contact-email-link")?.remove();
        document.getElementById("formStatus").after(emailLink);
        contactForm.reset();
    } catch (error) {
        setContactStatus(error.message, "error");
    } finally {
        button.disabled = false;
    }
}, true);

async function loadAccount() {
    try {
        const response = await fetch("/api/auth/me");
        const result = await response.json();
        signedIn = result.authenticated;
        accountNav.hidden = signedIn;
        logoutNav.hidden = !signedIn;
    } catch {
        signedIn = false;
    }
}

logoutButton.addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/");
});

function toggleChat(open) {
    chatPanel.hidden = !open;
    chatToggle.setAttribute("aria-expanded", String(open));
    if (open) chatInput.focus();
}

function addChatMessage(content, role) {
    const element = document.createElement("p");
    element.className = `chat-message ${role}`;
    element.textContent = content;
    chatMessages.append(element);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatToggle.addEventListener("click", () => toggleChat(chatPanel.hidden));
chatClose.addEventListener("click", () => toggleChat(false));

chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = chatInput.value.trim();
    if (!message) return;
    if (!signedIn) {
        chatNotice.textContent = "Please log in or register to use the assistant.";
        return;
    }
    chatNotice.textContent = "";
    addChatMessage(message, "user");
    chatInput.value = "";
    chatInput.disabled = true;
    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message, history: chatHistory })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Could not get a reply.");
        chatHistory.push({ role: "user", content: message }, { role: "assistant", content: result.reply });
        addChatMessage(result.reply, "assistant");
    } catch (error) {
        chatNotice.textContent = error.message;
    } finally {
        chatInput.disabled = false;
        chatInput.focus();
    }
});

loadAccount();
