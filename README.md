# Idea Lab Hub

**Student Innovation and Collaboration Platform**

A centralized web platform where students can pitch innovative ideas, form skill-based teams, undergo structured reviews, connect with mentors, and showcase approved projects to investors and industry partners.

> **Web Technology & Software Engineering Project**  
> Department of Computer Science and Engineering, KLE Technological University, Hubballi  
> **Under the Guidance of:** Ms. Indira Bidari and Ms. Muskan Indikar

---

## Team Members

| Roll No | Name | USN |
| :--- | :--- | :--- |
| 603 | Nithyathri N A | `01FE25BCS324` |
| 628 | Sumita Pagi | `01FE25BCS383` |
| 613 | Shubham Desai | `01FE25BCS335` |
| 620 | Prathamesh Patil | `01FE25BCS343` |

---

## User Roles

1. **Student** — Register/log in, build profile, submit ideas individually or as a team, upload supporting files, track review status, and request to join teams.
2. **Idea Reviewing Team** — Evaluate submitted ideas, mark Selected or Rejected with remarks, assign mentors, and publish selected ideas.
3. **Mentor** — View assigned projects, monitor team progress, communicate directly with teams, and provide feedback.
4. **Investor / Company** — Browse and filter published ideas, express interest, contact assigned mentors, and post industry problem statements.

---

## Tech Stack

- **Frontend:** React 19 + Vite 8
- **Backend & Auth:** Supabase (PostgreSQL, Email OTP, Email/Password, Google OAuth)
- **Styling:** Custom CSS with global theme variables (`#00b4d8` primary theme in `src/styles/global.css`)

---

## Project Structure

```text
├── public/
├── supabase/
│   └── schema.sql            # PostgreSQL schema & RLS policies reference
├── src/
│   ├── assets/               # Images & brand logo (ilh_logo.png)
│   ├── components/           # Reusable UI components (InteractiveLogo, BrandTitle, Sidebar, etc.)
│   ├── data/                 # Data models & mock datasets
│   ├── hooks/                # Custom React hooks (useAuth)
│   ├── pages/
│   │   ├── auth/             # LoginPage, SignupPage, CompleteProfilePage
│   │   ├── mentor/           # MentorDashboard, AssignedProjects, TeamProgress, MentorFeedback, ContactTeams, MentorRegistration
│   │   └── student/          # StudentProfile
│   ├── services/             # Supabase client & authService
│   ├── styles/
│   │   ├── global.css        # Global CSS variables & reset
│   │   ├── App.css           # App shell & layout styles
│   │   ├── components/       # Component stylesheets
│   │   └── pages/            # Page-specific stylesheets
│   ├── utils/                # Validation helpers
│   ├── App.jsx
│   └── main.jsx
├── .env.example              # Environment variable template
└── package.json
```

---

## Getting Started

1. **Clone and pull the latest `main`:**
   ```bash
   git clone https://github.com/Nithyathri-N-A/Idea-hub-lab.git
   cd Idea-hub-lab
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Build for production:**
   ```bash
   npm run build
   ```
