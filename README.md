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

---

## Teammate Guidelines & Workflow

### 1. Git Branching Rules
- **Never push directly to `main`.**
- Always pull the latest `main` before starting new work:
  ```bash
  git checkout main
  git pull origin main
  git checkout -b your-feature-branch
  ```
- Push your feature branch and open a **Pull Request** to merge into `main`.

### 2. Where to Add Your Code
- **Pages:** Put your `.jsx` pages inside `src/pages/<role>/` (`student/`, `mentor/`, `investor/`, `reviewer/`, `auth/`, or `shared/`).
- **Styles:** Keep `.css` files separate from `src/pages/` — place page stylesheets in `src/styles/pages/` and component stylesheets in `src/styles/components/`.
- **Supabase Queries:** Put database/API helper functions in `src/services/` and use the exact table & column names defined in `supabase/schema.sql`.

### 3. UI & Component Standards
- **Theme Colors:** Always use the global CSS variables from `src/styles/global.css` (`--color-primary` `#00b4d8`, `--color-primary-hover`, `--color-primary-bg`, etc.) instead of hardcoded colors.
- **Logo:** Always use `<InteractiveLogo />` (`src/components/InteractiveLogo.jsx`) whenever displaying the website logo — do not use a static `<img>`.
- **Loading States:** Always use `<GlobalLoader />` (`src/components/GlobalLoader.jsx`) for loading screens/sections instead of custom spinners.
- **Dropdowns:** Always use `<CustomSelect />` (`src/components/CustomSelect.jsx`) instead of raw `<select>` elements for consistent themed dropdown menus.
- **Role Isolation:** Register new role pages inside `ROLE_NAVIGATION` and `renderRolePage()` in `src/App.jsx` so each role (`student`, `mentor`, `investor`, `reviewer`) only sees its own workspace.
- **Navigation:** The app uses a unified left sidebar (with **Settings / Logout** at the bottom) — do not add duplicate top navbars or duplicate sidebars inside individual pages.
