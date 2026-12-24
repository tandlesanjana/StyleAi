<div align="center">

# [StyleAI](https://styleai-3778.ai.studio)
### Your personal AI stylist

**Discover your style. Dress with confidence.**

Explore outfit ideas, get AI-assisted styling suggestions, and organise wardrobe inspiration in one place.

[Open the live app](https://styleai-3778.ai.studio) · [View source code](https://github.com/tandlesanjana/StyleAi)

![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Google Gemini](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?logo=googlegemini&logoColor=white)
![License](https://img.shields.io/badge/Status-Published-8A6D7B)

</div>

---

## About

StyleAI is an AI-powered fashion styling web application designed to make everyday outfit decisions more creative and convenient. It brings outfit inspiration, styling guidance and wardrobe organisation together in one interface.

## Features

| Feature | What it does |
|---|---|
| AI Outfit Generator | Generates outfit ideas using style, occasion, weather, colours and preferences. |
| Photo Stylist | Accepts an image and provides AI-assisted styling suggestions. |
| Skin Tone Analyzer | Offers colour and styling guidance based on skin tone. |
| Wardrobe Manager | Helps organise clothing items and create outfit combinations. |
| Saved Looks | Keeps favourite outfit ideas in one place. |
| Style History | Makes previous styling recommendations accessible. |
| Fashion Chatbot | Answers fashion and styling questions. |
| Profile & Accounts | Supports sign-in and personal app features. |

Some personal features require an account.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| AI integration | Google Gemini API via `@google/genai` |
| Database | SQLite |
| Icons & UI | Lucide React, Motion |

## Project structure

```text
StyleAi/
├── src/
│   ├── components/   # Reusable interface components
│   ├── context/      # Application context
│   ├── utils/        # Shared utilities
│   ├── App.tsx       # Main application
│   ├── main.tsx      # Frontend entry point
│   └── types.ts      # TypeScript types
├── server/
│   ├── authStore.ts  # Authentication and data storage
│   ├── emailService.ts
│   └── security.ts
├── public/
├── server.ts         # Express server and API routes
├── package.json
└── vite.config.ts
```

## Run locally

### Requirements

- Node.js
- npm (or Bun)
- A [Google Gemini API key](https://aistudio.google.com/apikey)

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

Create a `.env` file in the project root, using `.env.example` as a reference.

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

Do not commit real credentials. Keep secrets in server-side environment variables or your hosting provider's secret manager.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL printed in your terminal.

### 5. Build and run for production

```bash
npm run build
npm start
```

## Environment variables

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Server-side access to Gemini AI features |
| `APP_URL` | Public application origin and password-reset links |
| `ALLOWED_ORIGINS` | Optional comma-separated list of trusted origins |
| `RESEND_API_KEY` | Optional Resend credential for password-reset emails |
| `EMAIL_FROM` | Optional sender address |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Optional SMTP configuration |

Password-reset email delivery remains disabled until an email provider is configured. The Gemini API key and Resend API key are separate credentials.

## Security notes

- Never commit `.env`, API keys, passwords or other secrets.
- Keep `.env.example` limited to placeholder values.
- Use HTTPS for public deployments and set `APP_URL` to the exact deployed origin.
- Review hosting-provider data persistence and backup options before relying on it for long-term user data.

## Project status

StyleAI is published and continuing to evolve. Features and design may be refined as the application is tested.

## Creator

**Tandle Sanjana**  
B.Tech, Computer Science and Engineering (Data Science) · MLRITM

---

<div align="center">

Made with care and a love for technology, fashion and creativity.

**StyleAI — Discover your style. Dress with confidence.**

</div>
