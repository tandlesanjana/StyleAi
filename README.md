<!-- StyleAI | Project README -->

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&height=190&color=0:F8D9E3,48:DDD0FF,100:CDEAF4&text=StyleAI&fontColor=493B60&fontSize=48&fontAlignY=38&desc=YOUR%20PERSONAL%20AI%20STYLIST&descAlignY=61&descSize=15&animation=fadeIn" width="100%" alt="StyleAI — Your personal AI stylist"/>

### Discover your style. Dress with confidence. ✨

A fashion styling web app that brings AI-powered outfit inspiration and personal style tools together.

<a href="https://styleai-3778.ai.studio"><img src="https://img.shields.io/badge/✨%20OPEN%20STYLEAI-Live%20Application-8B78C6?style=for-the-badge" alt="Open StyleAI"/></a>
<a href="https://github.com/tandlesanjana/StyleAi"><img src="https://img.shields.io/badge/VIEW-SOURCE%20CODE-493B60?style=for-the-badge&logo=github&logoColor=white" alt="View source code"/></a>

<br/>

<img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React"/>
<img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"/>
<img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite"/>
<img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"/>
<img src="https://img.shields.io/badge/Google_Gemini-AI-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Google Gemini"/>
<img src="https://img.shields.io/badge/Node.js-Backend-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js"/>
<img src="https://img.shields.io/badge/SQLite-Database-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite"/>

</div>

---

## 🌸 The idea behind StyleAI

Choosing an outfit can be fun — but figuring out what works for an occasion, a colour palette or your personal style can take time.

**StyleAI** is an AI-powered fashion styling web application designed to make that process easier and more creative. It combines outfit inspiration, styling guidance and wardrobe organisation in one interface.

## 📸 Application preview

A look at the StyleAI interface and its styling experience.

<table width="100%">
  <tr>
    <td width="58%" valign="top">
      <img src="./Screenshot%202026-12-24%20170739.png" width="100%" alt="StyleAI application screenshot 1"/>
      <br/><br/>
      <img src="./Screenshot%202026-12-24%20170937.png" width="100%" alt="StyleAI application screenshot 2"/>
      <br/><br/>
      <img src="./Screenshot%202026-12-25%20163703.png" width="100%" alt="StyleAI application screenshot 5"/>
    </td>
    <td width="42%" valign="top">
      <img src="./Screenshot%202026-12-24%20171020.png" width="100%" alt="StyleAI application screenshot 3"/>
      <br/><br/>
      <img src="./Screenshot%202026-12-24%20172917.png" width="125%" alt="StyleAI application screenshot 4"/>
    </td>
  </tr>
</table>

## 💫 What you can explore

| Feature | Description |
|---|---|
| 👗 **AI Outfit Generator** | Get outfit ideas based on style, occasion, weather, colours and preferences. |
| 📸 **Photo Stylist** | Upload an image and receive AI-assisted styling suggestions. |
| 🎨 **Skin Tone Analyzer** | Explore colour and styling guidance based on skin tone. |
| 🧥 **Wardrobe Manager** | Organise clothing items and create outfit combinations. |
| 💖 **Saved Looks** | Keep favourite outfit ideas together. |
| 🕰️ **Style History** | Revisit previous styling recommendations. |
| 💬 **Fashion Chatbot** | Ask questions and get fashion and styling guidance. |
| 👤 **Personal Profile** | Access account-based and personal app features. |

<sub>Some personal features require an account.</sub>

## 🪄 Built with

<div align="center">

| Area | Tools |
|---|---|
| **Frontend** | React 19 · TypeScript · Vite · Tailwind CSS |
| **Backend** | Node.js · Express |
| **AI** | Google Gemini API · `@google/genai` |
| **Database** | SQLite |
| **Interface** | Lucide React · Motion |

</div>

## 📚 Project Documentation

Explore the extended documentation for the project overview, features, technology stack, application structure, workflow, local setup, and security notes.

[📖 **Read the StyleAI Project Documentation**](./PROJECT_DOCUMENTATION.md)

## 🗂️ Project structure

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

## 🚀 Run it locally

### Prerequisites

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

### 3. Add environment variables

Create a `.env` file in the project root, using `.env.example` as a reference.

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

## 🔐 Environment & security

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Server-side access to Gemini AI features |
| `APP_URL` | Public application origin and password-reset links |
| `ALLOWED_ORIGINS` | Optional comma-separated list of trusted origins |
| `RESEND_API_KEY` | Optional Resend credential for password-reset emails |
| `EMAIL_FROM` | Optional sender address |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Optional SMTP configuration |

- Never commit `.env`, API keys, passwords or other secrets.
- Keep `.env.example` limited to placeholder values.
- Use HTTPS for public deployments and set `APP_URL` to the deployed origin.
- Password-reset email delivery remains disabled until an email provider is configured.
- The Gemini API key and Resend API key are separate credentials.

## 🛠️ Project status

StyleAI is published and evolving. Features and design may be refined as the application is tested.

## 👩‍💻 Created by

**Tandle Sanjana**  
B.Tech · Computer Science and Engineering (Data Science) · MLRITM

[LinkedIn](https://www.linkedin.com/in/sanjana-tandle-8a3986294/) · [GitHub](https://github.com/tandlesanjana)

---

<div align="center">

### A little technology, a little creativity, and a lot of personal style. 💗

**[Try StyleAI](https://styleai-3778.ai.studio)**

<img src="https://capsule-render.vercel.app/api?type=waving&height=100&section=footer&color=0:CDEAF4,50:DDD0FF,100:F8D9E3" width="100%" alt="Pastel footer"/>

</div>
