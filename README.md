# StyleAI — Your Personal AI Stylist

StyleAI is an AI-powered fashion styling web app that helps users explore outfit ideas, get personalized recommendations, and organize their style preferences and wardrobe.

**Live app:** https://styleai-3778.ai.studio  
**GitHub:** https://github.com/tandlesanjana/StyleAi

## Features

- **AI outfit generator** — get outfit recommendations based on style, occasion, weather, colours, and other preferences.
- **Photo stylist** — get styling suggestions based on an uploaded image.
- **Skin tone analyzer** — explore colour and styling guidance.
- **Wardrobe manager** — organize clothing items and use them in AI-assisted outfit combinations.
- **Saved looks** — keep favourite outfit recommendations.
- **Style history** — revisit recent recommendations.
- **Fashion chatbot** — ask fashion and styling questions.
- **User accounts and profile** — sign in and save personal styling preferences and app data.

Some personal features require signing in.

## Tech stack

- React 19
- TypeScript
- Vite
- Tailwind CSS
- Node.js and Express
- Google Gemini API (@google/genai)
- SQLite for server-side user data
- Lucide React icons

## Getting started

### Prerequisites

- Node.js and npm (or Bun)
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Clone the repository

```bash
git clone https://github.com/tandlesanjana/StyleAi.git
cd StyleAi
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a local `.env` file in the project root. Use `.env.example` as a reference.

At minimum, configure:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

Keep your real API key private. Never commit `.env`, API keys, passwords, or other secrets to GitHub. The repository's `.gitignore` is configured to exclude local environment files.

### 4. Run the development server

```bash
npm run dev
```

Open the local address printed in your terminal.

### 5. Build for production

```bash
npm run build
npm start
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Server-side Gemini API access for AI styling features. |
| `APP_URL` | Public app origin, used for origin checks and password-reset links. |
| `ALLOWED_ORIGINS` | Optional comma-separated list of additional trusted origins. |
| `RESEND_API_KEY` | Optional Resend API key for password-reset email delivery. |
| `EMAIL_FROM` | Optional sender address for password-reset emails. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Optional SMTP settings if using SMTP instead of Resend. |

Password-reset email delivery remains disabled until an email provider is configured. Do not add your Gemini key to `RESEND_API_KEY`; they are separate credentials.

## Security notes

- Gemini requests are handled through the server; keep the API key in server-side environment variables or your hosting provider's secrets manager.
- Do not publish a real `.env` file or paste secret values into source code.
- Use HTTPS for a public deployment and set `APP_URL` to the exact deployed origin.
- Review your hosting provider's data persistence and backup options before relying on it for long-term user data.

## Project status

StyleAI is published as an evolving project. Features and design may continue to improve as the app is tested and refined.

## Author

**Tandle Sanjana**  
Computer Science and Engineering (Data Science) student

---

*StyleAI — Discover your style. Dress with confidence.*
