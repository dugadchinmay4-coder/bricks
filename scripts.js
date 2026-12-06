
const form = document.getElementById("contactForm");
const statusMessage = document.getElementById("formStatus");
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const businessPhone = "919226341994";

function setStatus(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = `form-status ${type}`;
}

function openInquiry(product = "") {
    document.getElementById("contact").scrollIntoView({ behavior: "smooth" });
    const message = document.getElementById("message");
    message.value = product ? `I would like a quote for ${product}. ` : "";
    setStatus(product ? `Selected: ${product}. Add your requirements below.` : "");
    window.setTimeout(() => message.focus(), 500);
}

menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
});

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
        const target = document.querySelector(anchor.getAttribute("href"));
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
        navLinks.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
    });
});

document.querySelectorAll(".enquire-btn").forEach((button) => {
    button.addEventListener("click", () => openInquiry(button.dataset.product));
});

form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const message = document.getElementById("message").value.trim();

    if (!name || !email || !phone || !message) return setStatus("Please complete all fields.", "error");
    if (!/^[a-zA-Z][a-zA-Z .'-]*$/.test(name)) return setStatus("Please enter a valid name.", "error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setStatus("Please enter a valid email address.", "error");
    if (!/^\d{10}$/.test(phone)) return setStatus("Please enter a valid 10-digit mobile number.", "error");
    if (message.length < 10) return setStatus("Please write at least 10 characters about your requirement.", "error");

    const inquiry = ["Hello Shree R.C. Bhandari Bricks,", "", "I would like to make an inquiry.", `Name: ${name}`, `Email: ${email}`, `Mobile: ${phone}`, `Requirement: ${message}`].join("\n");
    const whatsappUrl = `https://wa.me/${businessPhone}?text=${encodeURIComponent(inquiry)}`;
    setStatus("Opening WhatsApp with your inquiry…", "success");
    window.open(whatsappUrl, "_blank", "noopener");
    form.reset();
});

document.getElementById("currentYear").textContent = new Date().getFullYear();

