# StyleAI — Project Documentation

## 1. Project Overview

**StyleAI** is an AI-powered fashion styling web application designed to help users explore outfit ideas, get styling guidance, and organise personal fashion choices in one place. The application combines an interactive web interface with AI-assisted styling features.

**Live application:** https://styleai-3778.ai.studio  
**Source code:** https://github.com/tandlesanjana/StyleAi

## 2. Project Goals

- Make outfit inspiration easier to explore.
- Offer styling suggestions based on user preferences and occasions.
- Bring multiple fashion-related tools into one application.
- Provide a clean, approachable interface for exploring personal style.

## 3. Features

| Feature | Description |
|---|---|
| AI Outfit Generator | Generates outfit ideas using styling preferences such as occasion, style, weather, and colours. |
| Photo Stylist | Accepts an image and provides AI-assisted styling suggestions. |
| Skin Tone Analyzer | Offers colour and styling guidance based on skin tone. |
| Wardrobe Manager | Helps users organise clothing items and create outfit combinations. |
| Saved Looks | Keeps favourite outfit ideas together. |
| Style History | Lets users revisit previous styling recommendations. |
| Fashion Chatbot | Provides conversational fashion and styling guidance. |
| Personal Profile | Provides access to account-based app features. |

Some personal features require an account.

## 4. Technology Stack

| Layer | Technology | Role |
|---|---|---|
| Frontend | React 19 | Component-based user interface |
| Language | TypeScript | Typed application code |
| Build tooling | Vite 6 | Development server and production build |
| Styling | Tailwind CSS | Interface styling |
| Backend | Node.js and Express | Server-side routes and application services |
| AI integration | Google Gemini API using `@google/genai` | AI-assisted fashion and styling features |
| Database | SQLite | Application data storage |
| Supporting libraries | Lucide React, Motion | Icons and interface animation |

## 5. Application Structure

The repository is organised around a React frontend and a Node.js/Express backend.

```text
StyleAi/
├── src/
│   ├── components/   # Reusable interface components
│   ├── context/      # Shared application context
│   ├── utils/        # Shared utilities
│   ├── App.tsx       # Main application component
│   ├── main.tsx      # Frontend entry point
│   └── types.ts      # TypeScript types
├── server/
│   ├── authStore.ts  # Authentication and data storage helpers
│   ├── emailService.ts
│   └── security.ts
├── public/           # Static assets
├── server.ts         # Express server and API routes
├── package.json
└── vite.config.ts
```

## 6. How the Application Works

1. A user opens the StyleAI web application.
2. The user explores the available styling tools and enters preferences or provides an image where the feature supports it.
3. AI-powered features use the server-side Gemini integration to request styling assistance.
4. The interface presents the resulting suggestions to the user.
5. Account-based areas provide access to personal features such as wardrobe organisation, saved looks, profile information, and style history.

The exact behaviour of each feature depends on its implementation and the configuration of the deployed application.

## 7. Run the Project Locally

### Prerequisites

- Node.js
- npm (or Bun)
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Step 1 — Clone the repository

```bash
git clone https://github.com/tandlesanjana/StyleAi.git
cd StyleAi
```

### Step 2 — Install dependencies

```bash
npm install
```

### Step 3 — Configure environment variables

Create a `.env` file in the project root. Use `.env.example` as a reference and provide your own credentials.

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

Optional email and origin settings are documented in `.env.example`. Password-reset email delivery requires a configured email provider; the relevant credentials are not interchangeable with the Gemini API key.

### Step 4 — Start the development server

```bash
npm run dev
```

Open the local address printed in the terminal.

### Step 5 — Build and run for production

```bash
npm run build
npm start
```

## 8. Environment and Security Notes

- Keep API keys and passwords in environment variables; never commit real secrets.
- Do not share your `.env` file. The repository's `.env.example` should contain placeholders only.
- Keep the Gemini API key on the server side rather than exposing it in frontend code.
- For a public deployment, use HTTPS and set `APP_URL` to the deployed application URL.
- Configure an email provider before expecting password-reset emails to be delivered.

## 9. Project Screenshots

The repository README includes screenshots of the application interface. Visit the [StyleAI repository](https://github.com/tandlesanjana/StyleAi) to view the previews and source files.

## 10. Skills Demonstrated

- React component-based development
- TypeScript
- Frontend and backend integration
- REST API and server-side integration
- Google Gemini API integration
- Database-backed application structure
- Environment variable and credential handling
- UI design and responsive application development

## 11. Project Links

- **Live application:** https://styleai-3778.ai.studio
- **GitHub repository:** https://github.com/tandlesanjana/StyleAi
- **Developer profile:** https://github.com/tandlesanjana
- **LinkedIn:** https://www.linkedin.com/in/sanjana-tandle-8a3986294/

---

*StyleAI — Discover your style. Dress with confidence.*
