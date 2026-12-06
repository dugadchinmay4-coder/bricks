# bricks

## Deploying

Neon provides the PostgreSQL database; the Flask website needs a separate web host. These steps use Render:

1. Create a Neon project and copy its pooled connection string from **Connect**.
2. In Render, create a **Web Service** connected to this GitHub repository and the `main` branch.
3. Use `pip install -r requirements.txt` as the build command and `gunicorn app:app` as the start command.
4. Add these environment variables to the Render service:
   - `DATABASE_URL`: the Neon pooled connection string.
   - `FLASK_SECRET_KEY`: a long, random secret value.
   - `GROQ_API_KEY`: optional; required to enable the chatbot.
   - `GROQ_MODEL`: optional; defaults to `openai/gpt-oss-20b`.
   - SMTP settings from `.env.example`: optional; required to send contact-form emails.
5. Deploy the service. The app creates its PostgreSQL tables when it starts.

Locally, the app continues to use `data/bricks.db` when `DATABASE_URL` is unset. Existing SQLite records are not automatically copied to Neon.
