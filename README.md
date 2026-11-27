# Student Opportunity Roadmap

**Plan Your Opportunities. Build Your Future.**

Student Opportunity Roadmap is a full-stack academic discovery and planning platform designed to help students (starting in Karnataka and expanding India-wide) discover scholarships, mentorships, entrance examinations, competitions, internships, and educational programs, check deterministic eligibility rules, and follow an adaptive academic roadmap.

---

## Features

### For Students
- **Opportunity Discovery & Filtering:** Search and filter approved opportunities by type, academic stage (`Class 10`, `Class 11`, `Class 12`, `Undergraduate`, `Postgraduate`), location scope (`Karnataka`, `Other Indian States`, `India-wide`), eligibility status, and deadline.
- **Deterministic Rule-Based Eligibility Engine:** Transparent, rule-based checks (no AI/ML) comparing a student's academic stage, percentage, stream, category, gender, state, and annual family income against each opportunity's published criteria—classifying listings as *Currently Eligible*, *Potential Future Opportunity*, *Currently Not Eligible*, or *More Information Needed*.
- **Adaptive Academic Roadmap:** Automatically tailored to the student's current academic stage and career goal (`Engineering`, `Medicine`, `Law`, `Commerce`, `Arts`, `Science`, `Government Services`, `Other`) with trackable milestone statuses (`Not Started`, `In Progress`, `Completed`).
- **Saved Opportunities & Dashboard:** Bookmark opportunities, track upcoming deadlines, and manage academic profile details.

### For Scholarship Organizations
- **Organization Legal Identity & KYC Profile:** Collects registered legal name, organization type (`NGO / Non-Profit Trust`, `Corporate (CSR)`, `Government Body`, `University / Educational Institution`, `Private Foundation`), registration/license ID, establishment year, `https://` website URL (with email-domain check), logo upload (`.png`/`.jpg`, max 2 MB), registered office address, student helpdesk email/helpline, and 4 required KYC `.pdf` uploads (max 5 MB each).
- **Controlled Submission Workflow:** Organizations submit opportunities as `Pending Review (Draft)` and can edit/resubmit listings marked `Needs Correction`. Organizations cannot self-publish listings or self-verify their own accounts.

### For Administrators
- **Admin Verification Dashboard:** View platform statistics, review submitted opportunities (`Approve & Publish`, `Request Correction`, `Reject`, `Suspend`, `Mark Expired`, `Reactivate`), and maintain an audit log of review decisions.
- **Organization KYC Verification:** Inspect organization legal details, view private KYC PDF documents via short-lived signed links, and approve or request corrections.
- **User Directory & Contact Inbox:** Browse registered Student, Organization, and Admin accounts and read student/visitor messages submitted via the Contact page.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, React Router, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express
- **Database, Auth & Storage:** Supabase PostgreSQL (with Row Level Security), Supabase Authentication, Supabase Storage

---

## Project Structure

```text
.
├── index.html                 # HTML entry point
├── server.ts                  # Express server (Vite middleware in dev, dist/ in prod)
├── .env.example               # Environment variable template
├── supabase/
│   ├── schema.sql             # Database tables, triggers, RLS policies, and Storage buckets
│   └── seed.sql               # 12 clearly marked Demo Opportunities across Karnataka & India
└── src/
    ├── App.tsx                # Application routes and role-protected navigation
    ├── components/            # Navbar, Footer, OpportunityCard, OrganizationProfileForm, UI helpers
    ├── context/               # AuthContext and ToastContext
    ├── data/                  # Demo opportunity & profile datasets for local preview
    ├── layouts/               # MainLayout wrapper
    ├── lib/                   # Supabase client initialization & URL normalization
    ├── pages/                 # Public, Student, Organization, and Admin pages
    ├── services/              # Data access layer (Supabase + local preview fallback)
    ├── types/                 # Shared TypeScript interfaces and types
    └── utils/                 # Rule-based eligibility engine, roadmap generator, URL validation
```

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- A free [Supabase](https://supabase.com) project (optional: the app also runs in Local Preview Mode without Supabase credentials)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL="https://<your-project-ref>.supabase.co"
VITE_SUPABASE_ANON_KEY="<your-public-anon-key>"

ADMIN_EMAIL="srujands87@gmail.com"
ADMIN_PASSWORD="<your-admin-password>"
```

> **Note:** Use your bare Supabase Project URL (`https://<project-ref>.supabase.co`) from **Supabase → Project Settings → API**—do not append `/rest/v1`.

### 3. Initialize Supabase Database & Storage
1. Open your Supabase project and go to **SQL Editor → New query**.
2. Paste and run the full contents of `supabase/schema.sql`. This creates all 8 tables, triggers, Row Level Security policies, table privileges, and Storage buckets (`organization-logos` and private `organization-kyc`).
3. *(Optional)* Open another query, paste and run `supabase/seed.sql` to populate 12 clearly marked Demo Opportunities.
4. To create the Admin account, open **Authentication → Users → Add user → Create new user**, enter the email configured in `ADMIN_EMAIL` with your chosen password, check **Auto Confirm User**, and re-run `supabase/schema.sql` if the user was created before the schema.

### 4. Run the Application

**Development server (runs on port 3000):**
```bash
npm run dev
```

**Type-check and build for production:**
```bash
npm run lint
npm run build
```

**Start production server:**
```bash
NODE_ENV=production npm start
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express + Vite development server on port `3000` |
| `npm run build` | Builds the production frontend bundle into `dist/` |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm start` | Starts the Express server (`server.ts`) |
| `npm run clean` | Removes generated `dist/` output |

---

## Security Highlights

- **Row Level Security (RLS):** Every table in PostgreSQL enforces least-privilege access—students only access their own profiles, roadmaps, and saved items; public users only read `Approved` + `Published` opportunities; contact messages are readable only by Admins.
- **Anti-Escalation Triggers:** Database triggers prevent client-side role elevation on `profiles` and block organizations from self-verifying their KYC status.
- **Private KYC Storage:** Sensitive KYC PDFs are validated by file size, extension, and `%PDF-` header bytes, stored in a private Supabase Storage bucket, and viewed exclusively via short-lived signed URLs by the owning organization or Admins.
- **No Hardcoded Secrets:** Credentials and API keys are read strictly from environment variables and ignored via `.gitignore`.
