<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0077b6,50:00b4d8,100:90e0ef&height=210&section=header&text=IDEA%20LAB%20HUB&fontSize=58&fontColor=ffffff&fontAlignY=38&animation=fadeIn&desc=Campus%20Innovation%2C%20Mentorship%20%26%20Investor%20Discovery%20Platform&descSize=19&descAlignY=62" width="100%" alt="Idea Lab Hub Banner" />

<br />

<a href="https://idea-lab-hub.vercel.app" target="_blank">
  <img src="https://readme-typing-svg.demolab.com?font=Fredoka&weight=700&size=28&duration=3000&pause=900&color=0077B6&center=true&vCenter=true&width=760&height=54&lines=Pitch+Raw+Student+Ideas+to+Real+Impact;Collaborate+in+Skill-Based+Teams+%26+Live+Chat;Get+Evaluated%2C+Mentored+%26+Backed+by+Companies" alt="Animated Tagline" />
</a>

<br />

<a href="https://idea-lab-hub.vercel.app" target="_blank">
  <img src="https://img.shields.io/badge/LIVE%20DEMO-%20OPEN%20IDEA%20LAB%20HUB%20%E2%86%97-00b4d8?style=for-the-badge&logo=vercel&logoColor=white" height="44" alt="Live Demo Button" />
</a>

<br /><br />

<img src="https://img.shields.io/badge/React-19-00b4d8?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
<img src="https://img.shields.io/badge/Vite-8-0096c7?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
<img src="https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Realtime-0077b6?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
<img src="https://img.shields.io/badge/Responsive-Mobile%20%26%20Desktop-03045e?style=for-the-badge" alt="Responsive UI" />

</div>

---

<h1>About Idea Lab Hub</h1>

**Idea Lab Hub** is a centralized, real-time web platform built to bridge the gap between **student innovators**, **reviewing committees**, **mentors**, and **companies/investors**. Instead of scattered spreadsheets, emails, and ad-hoc chat groups, Idea Lab Hub provides a structured, transparent lifecycle—taking student ideas from initial team formation all the way to mentored prototypes, public upvoting, and industry-backed **Success Stories**.

---

<h1>End-to-End Innovation Lifecycle</h1>

```mermaid
flowchart LR
    A["1. Team & Draft"] --> B["2. Submit for Review"]
    B --> C{"3. Reviewer Evaluation"}
    C -- "Rejected" --> D["Revise & Resubmit"]
    D --> C
    C -- "Selected" --> E["4. Mentor Assigned"]
    E --> F["5. Published to Showcase"]
    F --> G["6. Join Requests & Upvotes"]
    F --> H["7. Investor Selection"]
    H --> I["8. Success Stories"]
```

---

<h1>Role-Based Workspaces</h1>

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>1. Student Workspace</h3>
      <ul>
        <li>Create teams, invite peers by email, and track real-time <b>Pending / Accepted / Rejected</b> responses.</li>
        <li>Draft ideas with problem statements, proposed solutions, Pitch Slides (PDF), and Explainer Videos.</li>
        <li>Track review decisions—<b>Selected</b> ideas lock and unlock Prototyping deliverables; <b>Rejected</b> ideas unlock for revision and resubmission.</li>
        <li>Send <b>Join Requests</b> to published teams not yet claimed by companies, with full applicant profile inspection for all teammates and Lead-only approval.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>2. Reviewing Team Workspace</h3>
      <ul>
        <li>Dedicated queue displaying only submitted student ideas (<code>is_submitted = true</code>).</li>
        <li>Evaluate proposals with structured <b>Selected</b> or <b>Rejected</b> decisions and actionable remarks.</li>
        <li>View complete <b>Previous Review History</b> when evaluating resubmitted ideas.</li>
        <li>Assign qualified <b>Mentors</b> directly to selected student teams.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>3. Mentor Workspace</h3>
      <ul>
        <li>View all student teams and ideas assigned by the reviewing team.</li>
        <li>Communicate directly with Team Leads and interested Companies via real-time chat.</li>
        <li>Control public visibility with <b>Publish / Unpublish to Showcase</b>.</li>
        <li>Retain exclusive authority to close and delete mentored projects prior to company selection.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>4. Investor / Company Portal</h3>
      <ul>
        <li>Browse and filter only vetted, mentor-published innovations.</li>
        <li>Express funding or collaboration interest and connect directly with project mentors and team leads.</li>
        <li>Post real-world <b>Industry Problem Statements</b> for students to solve.</li>
        <li>Company-selected innovations automatically graduate from the Ideas feed into <b>Success Stories</b>.</li>
      </ul>
    </td>
  </tr>
</table>

> **Public Visitors & Role-less Voters:** Guests and signed-in voters can explore **What We Do**, **Ideas**, and **Success Stories**, upvote reviewer-selected ideas in real time, and optionally choose a role at any time via **Login as a Role**.

---

<h1>Key Platform Highlights</h1>

- **Conditional Real-Time Chat:** Powered by Supabase Realtime WebSockets across three channels—**Team Chat** (enabled when a team has more than one member), **Mentor ↔ Team Lead Chat** (enabled once a mentor is assigned; view-only for other teammates), and **Company ↔ Mentor Chat**.
- **Role-Change Safety Net:** Users can switch roles during early onboarding before completing a role profile or creating any team, idea, review, or assignment.
- **Cache-First Instant Navigation:** Session caching renders previously loaded views immediately while silently syncing fresh updates in the background.
- **Relational Data Integrity:** 16 normalized PostgreSQL tables with `ON DELETE CASCADE` rules ensure clean removal of teams, members, attachments, reviews, upvotes, and messages.
- **Fully Responsive Experience:** Adaptive layouts, mobile navigation drawer, custom themed scrollbars, and tactile button feedback across desktop, tablet, and mobile screens.

---

<h1>Tech Stack</h1>

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Custom CSS3 Design System |
| **Backend & Database** | Supabase (PostgreSQL, Row-Level Security, Realtime WebSockets) |
| **Authentication** | Supabase Auth (Email/Password, Google OAuth) |
| **Deployment** | Vercel |

---

<h1>Team &amp; Mentorship</h1>

<div align="center">

**Web Technology &amp; Software Engineering Project**  
*Department of Computer Science and Engineering, KLE Technological University, Hubballi*  
**Under the Guidance of:** *Ms. Indira Bidari* &amp; *Ms. Muskan Indikar*

<br />

| Roll No | Team Member | USN |
| :---: | :--- | :---: |
| **603** | **Nithyathri N A** | `01FE25BCS324` |
| **613** | **Shubham Desai** | `01FE25BCS335` |
| **620** | **Prathamesh Patil** | `01FE25BCS343` |
| **628** | **Sumita Pagi** | `01FE25BCS383` |

<br />

<a href="https://idea-lab-hub.vercel.app" target="_blank">
  <img src="https://img.shields.io/badge/VISIT%20LIVE%20PROJECT-idea--lab--hub.vercel.app-0077b6?style=for-the-badge&logo=vercel&logoColor=white" height="38" alt="Visit Live Project" />
</a>

</div>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:90e0ef,50:00b4d8,100:0077b6&height=110&section=footer" width="100%" alt="Footer Wave" />
