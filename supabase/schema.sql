-- ====================================================================
-- IDEA LAB HUB - SUPABASE DATABASE SCHEMA
-- Reference schema for Supabase PostgreSQL database
-- ====================================================================

-- Role Enum Type
CREATE TYPE public.user_role AS ENUM ('student', 'mentor', 'investor', 'reviewer');

-- 1. Core Users Table
CREATE TABLE public.users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role public.user_role,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  avatar_url VARCHAR(500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Reviewers Profile Table
CREATE TABLE public.reviewers (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Students Profile Table
CREATE TABLE public.students (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  usn VARCHAR(50) UNIQUE,
  college VARCHAR(255),
  branch VARCHAR(120),
  year_of_study INTEGER,
  skills TEXT,
  interest TEXT,
  github VARCHAR(255),
  portfolio VARCHAR(255),
  linkedin VARCHAR(255),
  city VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Organizations (Companies / Investors) Table
CREATE TABLE public.organizations (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  org_name VARCHAR(255) NOT NULL,
  description TEXT,
  industry VARCHAR(120),
  org_type VARCHAR(100),
  website VARCHAR(255),
  linkedin VARCHAR(255),
  focus_fields TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Industry Problems Table
CREATE TABLE public.industry_problems (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  problem VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  domain VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Mentors Profile Table
CREATE TABLE public.mentors (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  designation VARCHAR(150),
  organization VARCHAR(255),
  department VARCHAR(150),
  qualification VARCHAR(255),
  experience VARCHAR(100),
  field VARCHAR(150),
  github VARCHAR(255),
  portfolio VARCHAR(255),
  linkedin VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Teams Table
CREATE TABLE public.teams (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idea_id INTEGER,
  team_name VARCHAR(255) NOT NULL,
  lead_id INTEGER REFERENCES public.students(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Ideas Table
CREATE TABLE public.ideas (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  team_id INTEGER REFERENCES public.teams(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  problem TEXT,
  solution TEXT,
  domain VARCHAR(120),
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  is_submitted BOOLEAN NOT NULL DEFAULT FALSE,
  is_reviewed BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Link teams.idea_id after ideas table exists
ALTER TABLE public.teams
  ADD CONSTRAINT fk_teams_idea
  FOREIGN KEY (idea_id) REFERENCES public.ideas(id) ON DELETE CASCADE;

-- 9. Team Members Junction Table
CREATE TABLE public.team_members (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  team_id INTEGER NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  member_role VARCHAR(100),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_team_student UNIQUE (team_id, student_id)
);

-- 10. Join Requests & Team Invitations Table
CREATE TABLE public.join_requests (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  request_type VARCHAR(30) NOT NULL DEFAULT 'INVITE',
  message TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  is_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_join_request_student_team UNIQUE (student_id, team_id)
);

-- 11. Idea Attachments Table
CREATE TABLE public.idea_attachments (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idea_id INTEGER NOT NULL REFERENCES public.ideas(id) ON DELETE CASCADE,
  file_url VARCHAR(500) NOT NULL,
  file_type VARCHAR(100),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Idea Reviews Table
CREATE TABLE public.idea_reviews (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idea_id INTEGER NOT NULL REFERENCES public.ideas(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL,
  remarks TEXT,
  is_selected BOOLEAN NOT NULL DEFAULT FALSE,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Mentor Assignments Table
CREATE TABLE public.mentor_assignments (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idea_id INTEGER NOT NULL REFERENCES public.ideas(id) ON DELETE CASCADE,
  mentor_id INTEGER NOT NULL REFERENCES public.mentors(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_mentor_idea UNIQUE (idea_id, mentor_id)
);

-- 14. Investor Interests & Mentor Outreach Table
CREATE TABLE public.investor_interests (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  idea_id INTEGER NOT NULL REFERENCES public.ideas(id) ON DELETE CASCADE,
  interest_type VARCHAR(50) NOT NULL DEFAULT 'INTERESTED',
  message TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'SENT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_investor_idea UNIQUE (org_id, idea_id)
);

-- 15. Idea Upvotes Table
CREATE TABLE public.idea_upvotes (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idea_id INTEGER NOT NULL REFERENCES public.ideas(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_idea_user_upvote UNIQUE (idea_id, user_id)
);

-- 16. Real-Time Chat Messages Table
CREATE TABLE public.chat_messages (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idea_id INTEGER NOT NULL REFERENCES public.ideas(id) ON DELETE CASCADE,
  channel_type VARCHAR(30) NOT NULL,
  org_id INTEGER REFERENCES public.organizations(id) ON DELETE CASCADE,
  sender_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  sender_role VARCHAR(30) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow email lookup for login"
ON public.users FOR SELECT
USING (true);

CREATE POLICY "Allow insert during registration"
ON public.users FOR INSERT
WITH CHECK (true);

CREATE POLICY "Allow users to update own profile"
ON public.users FOR UPDATE
USING (true);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow students read"
ON public.students FOR SELECT
USING (true);

CREATE POLICY "Allow students insert"
ON public.students FOR INSERT
WITH CHECK (true);

CREATE POLICY "Allow students update"
ON public.students FOR UPDATE
USING (true);
