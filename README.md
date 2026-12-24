<div align="center">

# [✨ StyleAI](https://styleai-3778.ai.studio)

### Your personal AI stylist

**Discover your style. Dress with confidence.**

Explore outfit ideas, get AI-powered styling suggestions, and keep your wardrobe inspiration organised — all in one place.

[🌐 Open StyleAI](https://styleai-3778.ai.studio) · [💻 View source](https://github.com/tandlesanjana/StyleAi)

![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-Ready-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Powered-646CFF?logo=vite&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?logo=googlegemini&logoColor=white)

</div>

---

## 💗 About the project

StyleAI is an AI-powered fashion styling web application designed to make everyday outfit decisions more creative and convenient. Get inspiration for different occasions, explore colours that complement you, and organise looks that match your personal taste.

## ✨ What you can do

| Feature | Description |
| --- | --- |
| 👗 **AI Outfit Generator** | Generate outfit ideas based on your style, occasion, weather, colours, and preferences. |
| 📸 **Photo Stylist** | Upload an image and receive AI-assisted styling suggestions. |
| 🎨 **Skin Tone Analyzer** | Explore colour and styling guidance based on your skin tone. |
| 🧥 **Wardrobe Manager** | Organise clothing items and create outfit combinations from your wardrobe. |
| 💖 **Saved Looks** | Keep your favourite outfit ideas in one place. |
| 🕘 **Style History** | Revisit previous styling recommendations. |
| 💬 **Fashion Chatbot** | Ask questions and get help with fashion and styling. |
| 👤 **Profile & Accounts** | Sign in to save personal preferences and app data. |

> Some personal features require you to sign in.

## 🛠️ Built with

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| AI | Google Gemini API (`@google/genai`) |
| Database | SQLite |
| Icons | Lucide React |

## 🚀 Run it locally

### Requirements

- Node.js and npm (or Bun)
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

### 3. Set up environment variables

Create a `.env` file in the project root, using `.env.example` as your guide.

At minimum, add:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

### 4. Start the development server

```bash
npm run dev
```

Open the local URL shown in your terminal.

### 5. Build for production

```bash
npm run build
npm start
```

## 🔐 Environment variables

| Variable | What it is used for |
| --- | --- |
| `GEMINI_API_KEY` | Server-side access to Gemini AI features. |
| `APP_URL` | Public app origin, used for origin checks and password-reset links. |
| `ALLOWED_ORIGINS` | Optional comma-separated list of additional trusted origins. |
| `RESEND_API_KEY` | Optional Resend credential for password-reset emails. |
| `EMAIL_FROM` | Optional sender address for password-reset emails. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Optional SMTP configuration if using SMTP instead of Resend. |

Password-reset email delivery stays disabled until an email provider is configured. The Gemini API key and Resend API key are different credentials.

## 🛡️ Security

- Keep your real API key in server-side environment variables or your hosting provider's secrets manager.
- Never commit `.env`, API keys, passwords, or other secrets.
- Keep `.env.example` limited to placeholder values.
- Use HTTPS for public deployments and set `APP_URL` to the exact deployed origin.
- Check your hosting provider's data-persistence and backup options before relying on it for long-term user data.

## 🌷 Project status

StyleAI is published and continuing to evolve. Features and design may be refined as the application is tested.

## 👩‍💻 About the creator

**Tandle Sanjana**  
Computer Science and Engineering (Data Science)

---

<div align="center">

Made with 💗 and a love for technology, fashion, and creativity.

**StyleAI — Discover your style. Dress with confidence.**

</div>
