# bricks

## Deploying

Neon provides the PostgreSQL database; the Flask website runs on Render. In Render, create a Blueprint from this repository's `main` branch and use the included `render.yaml`. Choose the Free instance and provide `DATABASE_URL` when prompted, using the pooled connection string from the Neon project's **Connect** dialog. Render generates `FLASK_SECRET_KEY`; the app creates its PostgreSQL tables when it starts.

`GROQ_API_KEY` is optional and enables the chatbot. SMTP settings from `.env.example` are optional and enable contact-form emails.

Locally, the app continues to use `data/bricks.db` when `DATABASE_URL` is unset. Existing SQLite records are not automatically copied to Neon.
