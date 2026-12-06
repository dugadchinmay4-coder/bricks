"""Flask server for Shree R.C. Bhandari Bricks."""

import os
import re
import sqlite3
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage
from functools import wraps
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory, session
from groq import Groq
from werkzeug.security import check_password_hash, generate_password_hash

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATABASE = DATA_DIR / "bricks.db"
load_dotenv(BASE_DIR / ".env")

app = Flask(__name__)
app.config.update(
    SECRET_KEY=os.environ.get("FLASK_SECRET_KEY", "change-this-before-deploying"),
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
)

BUSINESS_EMAIL = os.environ.get("BUSINESS_EMAIL", "sachinbhandari14.sb@gmail.com")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-20b")


def db_connection():
    DATA_DIR.mkdir(exist_ok=True)
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def initialise_database():
    with db_connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS inquiries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                phone TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )


def api_error(message, status=400):
    return jsonify({"ok": False, "message": message}), status


def logged_in_only(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            return api_error("Please sign in to use the chatbot.", 401)
        return view(*args, **kwargs)
    return wrapped


def current_user():
    if "user_id" not in session:
        return None
    with db_connection() as connection:
        return connection.execute(
            "SELECT id, name, email FROM users WHERE id = ?", (session["user_id"],)
        ).fetchone()


def valid_email(value):
    return re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value) is not None


def send_inquiry_email(name, email, phone, message):
    """Send only when optional SMTP credentials have been configured."""
    smtp_user = os.environ.get("SMTP_USER")
    smtp_password = os.environ.get("SMTP_PASSWORD")
    if not smtp_user or not smtp_password:
        return False

    email_message = EmailMessage()
    email_message["Subject"] = f"New website inquiry from {name}"
    email_message["From"] = smtp_user
    email_message["To"] = BUSINESS_EMAIL
    email_message.set_content(
        f"Name: {name}\nEmail: {email}\nPhone: {phone}\n\nRequirement:\n{message}"
    )

    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.environ.get("SMTP_PORT", "465"))
    if smtp_port == 465:
        with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as server:
            server.login(smtp_user, smtp_password)
            server.send_message(email_message)
    else:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(email_message)
    return True


@app.get("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/auth")
def auth_page():
    return send_from_directory(BASE_DIR, "auth.html")


@app.get("/styles.css")
@app.get("/scripts.js")
@app.get("/app.js")
@app.get("/auth.js")
def public_file():
    return send_from_directory(BASE_DIR, request.path.lstrip("/"))


@app.get("/images/<path:filename>")
def image_file(filename):
    return send_from_directory(BASE_DIR / "images", filename)


@app.get("/api/auth/me")
def auth_me():
    user = current_user()
    if not user:
        return jsonify({"authenticated": False})
    return jsonify({"authenticated": True, "user": {"name": user["name"], "email": user["email"]}})


@app.post("/api/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    if not re.fullmatch(r"[A-Za-z][A-Za-z .'-]{1,49}", name):
        return api_error("Please enter your full name.")
    if not valid_email(email):
        return api_error("Please enter a valid email address.")
    if len(password) < 8:
        return api_error("Password must contain at least 8 characters.")

    try:
        with db_connection() as connection:
            cursor = connection.execute(
                "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
                (name, email, generate_password_hash(password), datetime.now(timezone.utc).isoformat()),
            )
            session.clear()
            session["user_id"] = cursor.lastrowid
    except sqlite3.IntegrityError:
        return api_error("An account already exists with this email.", 409)
    return jsonify({"ok": True, "message": "Account created successfully.", "name": name}), 201


@app.post("/api/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    with db_connection() as connection:
        user = connection.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not user or not check_password_hash(user["password_hash"], password):
        return api_error("Incorrect email or password.", 401)
    session.clear()
    session["user_id"] = user["id"]
    return jsonify({"ok": True, "message": "Signed in successfully.", "name": user["name"]})


@app.post("/api/auth/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})


@app.post("/api/contact")
def contact():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    phone = re.sub(r"\D", "", str(data.get("phone", "")))
    message = str(data.get("message", "")).strip()
    if not name or not valid_email(email) or len(phone) != 10 or len(message) < 10 or len(message) > 500:
        return api_error("Please provide a valid name, email, 10-digit phone number, and message.")

    with db_connection() as connection:
        connection.execute(
            "INSERT INTO inquiries (name, email, phone, message, created_at) VALUES (?, ?, ?, ?, ?)",
            (name, email, phone, message, datetime.now(timezone.utc).isoformat()),
        )
    try:
        emailed = send_inquiry_email(name, email, phone, message)
    except (OSError, smtplib.SMTPException):
        emailed = False
    return jsonify({"ok": True, "emailed": emailed, "recipient": BUSINESS_EMAIL})


@app.post("/api/chat")
@logged_in_only
def chat():
    data = request.get_json(silent=True) or {}
    message = str(data.get("message", "")).strip()
    history = data.get("history", [])
    if not message or len(message) > 1200:
        return api_error("Please enter a message of up to 1,200 characters.")
    if not isinstance(history, list):
        return api_error("Invalid chat history.")
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        return api_error("Chatbot is not configured yet.", 503)

    messages = [{"role": "system", "content": "You are the helpful assistant for Shree R.C. Bhandari Bricks in Nashik, Maharashtra. Answer clearly and briefly about bricks, sand, aggregate, quotations and delivery. Do not invent prices, stock or delivery times. For an exact quote, ask the visitor to submit the contact form or WhatsApp +91 9226341994."}]
    for item in history[-8:]:
        if isinstance(item, dict) and item.get("role") in {"user", "assistant"} and isinstance(item.get("content"), str):
            messages.append({"role": item["role"], "content": item["content"][:1200]})
    messages.append({"role": "user", "content": message})

    try:
        client = Groq(api_key=api_key)
        completion = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            temperature=0.4,
            max_completion_tokens=450,
        )
        answer = completion.choices[0].message.content
    except Exception:
        return api_error("The chatbot is temporarily unavailable. Please try again shortly.", 503)
    return jsonify({"ok": True, "reply": answer})


initialise_database()


if __name__ == "__main__":
    app.run(debug=True)
