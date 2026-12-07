# 🌱 AgriSkillHub
### AI-Powered Agriculture Education, Skill Development & Industry Collaboration Platform

<p align="center">
  An integrated platform connecting students, farmers, colleges, trainers, and agricultural companies through digital learning and AI-powered agricultural assistance.
</p>

---

## 📌 About the Project

**AgriSkillHub** is a full-stack agriculture education and skill development platform designed to bridge the gap between agricultural education and industry requirements.

The platform provides role-based dashboards, agriculture learning resources, course enrollment, and AI-assisted crop image analysis. It aims to create a collaborative ecosystem where learners and agricultural professionals can access knowledge, develop practical skills, and explore opportunities.

## 🌐 Live Demo

🚀 **AgriSkillHub is deployed and available online!**

🔗 **Live Website:** https://agriskillhub.onrender.com

💻 **Source Code:** https://github.com/nisha29-ai/AgriSkillHub

## ✨ Key Features

### 👥 Role-Based Access
- Separate access for Students, Farmers, Trainers, Colleges, Companies, and Administrators.
- User authentication and profile management.
- Role access requests with administrator approval.

### 📚 Agriculture Learning
- Agriculture-focused courses and learning resources.
- Course enrollment and lesson navigation.
- Structured written learning materials.

### 🤖 AI-Powered Crop Analysis
- Upload crop images for AI-assisted observations.
- Gemini AI analyzes visible crop characteristics and symptoms.
- Provides possible explanations and suggested next steps.
- Stores crop images and analysis records using Supabase.

*AI-generated observations are informational and should be verified by qualified agricultural experts.*

### 🌾 Farmer Dashboard
- Crop check-in interface.
- Image upload and analysis results.
- Agricultural learning resources.

### 🏅 Certificates
- Certificate preview and downloadable sample certificate functionality.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express |
| API | tRPC |
| Database | Supabase |
| Authentication | Supabase Auth |
| File Storage | Supabase Storage |
| AI Integration | Google Gemini API |
| Database Tooling | Drizzle ORM |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

```text
              AgriSkillHub Users
                      |
                      v
             React + TypeScript
                Frontend
                      |
                      v
               tRPC API Layer
                      |
              Node.js + Express
                      |
          +-----------+-----------+
          |           |           |
          v           v           v
       Supabase    Gemini AI   Supabase
       Database    Crop Image  Storage
       & Auth      Analysis    Crop Images
          |           |           |
          +-----------+-----------+
                      |
                      v
              User Dashboard
```

## 🚀 Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- pnpm
- Git
- A Supabase project
- A Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/nisha29-ai/AgriSkillHub.git
cd AgriSkillHub
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env.local
```

Configure your own Supabase and Gemini credentials in `.env.local`.

**Important:** Never commit `.env.local` or expose private API keys.

### 4. Configure Supabase

- Create a Supabase project.
- Configure the required environment variables.
- Apply the database migrations.
- Configure the required storage bucket and access policies.

For detailed instructions, refer to [PHASE2_SETUP.md](./PHASE2_SETUP.md).

### 5. Run the Application

```bash
pnpm dev
```

Open:

```text
http://localhost:3000
```

## 📂 Project Structure

```text
AgriSkillHub/
│
├── client/
│   └── src/
│       ├── components/
│       ├── pages/
│       └── lib/
│
├── server/
│   ├── _core/
│   ├── phase2-router.ts
│   └── gemini.ts
│
├── supabase/
│   └── migrations/
│
├── shared/
├── public/
├── PHASE2_SETUP.md
├── package.json
└── README.md
```

## 🧪 Available Commands

| Command | Description |
|---|---|
| `pnpm dev` | Start development server |
| `pnpm build` | Build the application |
| `pnpm start` | Start production server |
| `pnpm check` | Run TypeScript checks |
| `pnpm test` | Run application tests |
| `pnpm db:migrate` | Apply database migrations |
| `pnpm db:push` | Generate and apply schema changes |

## 🔮 Future Enhancements

- Persistent lesson completion and course progress tracking.
- Dynamic certificates based on verified course completion.
- Crop analysis history and reporting.
- Multilingual agricultural learning support.
- Weather-based crop recommendations.
- Internship and industry collaboration modules.
- Improved analytics for learners and agricultural organizations.

## 👩‍💻 Developer

**Nisha Kumari**  
B.E. Computer Science and Engineering – AI & ML  
Sapthagiri NPS University

- GitHub: [@nisha29-ai](https://github.com/nisha29-ai)
- Project Repository: [AgriSkillHub](https://github.com/nisha29-ai/AgriSkillHub)

---

<p align="center">
  🌱 <b>AgriSkillHub</b> — Empowering Agriculture Through Technology and Learning.
</p>
