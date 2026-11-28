# Student Opportunity Roadmap - Project Summary

## Project Structure

This is a full-stack React + Express + Supabase application for managing student opportunities, organizations, and career roadmaps.

### Key Files

| File | Purpose |
|------|---------|
| `src/main.tsx` | React entry point |
| `server.ts` | Express backend with admin auth, API routes |
| `supabase/schema.sql` | Database schema, RLS policies, triggers |
| `vite.config.ts` | Vite config with esbuild for building |
| `package.json` | Dependencies and scripts |
| `.env` | Environment variables (Supabase + Admin config) |

### Core Features

- **Student Portal**: Registration, profile management, opportunity browsing, save opportunities
- **Organization Portal**: Organization registration, KYC document management, opportunity submissions
- **Admin Dashboard**: User/opportunity verification, review management, system oversight
- **Authentication**: Supabase Auth with role-based access (Student/Organization/Admin)
- **Roadmap Generation**: Personalized learning paths based on student data
- **Contact System**: Message submissions viewable only by admins

### Technology Stack

- **Frontend**: React 19, React Router 7, Tailwind CSS 4, Lucide icons
- **Backend**: Express, Node.js, Vite dev server
- **Database**: Supabase Postgres with Row Level Security
- **Build**: Vite + esbuild (rollup avoided due to Windows native binding issues)
- **Styling**: Tailwind CSS 4 with `@tailwindcss/vite` plugin

### Deployment-Ready Configuration

The project is configured for production deployment:

1. **Vite config** uses `esbuild` instead of `rollup` to avoid native binding issues on Windows
2. **Express server** (`server.ts`) serves the `dist/` folder in production mode
3. **Environment variables** are clearly separated between frontend (VITE_) and backend (ADMIN_)
4. **Supabase schema** includes complete RLS policies for secure multi-tenant access

### Build Commands

```bash
# Install dependencies
npm install

# Build with esbuild (recommended for Windows)
npm run build

# Start production server
npm start

# Or dev mode
npm run dev
```

### Environment Variables (.env)

```env
# Frontend (safe to expose to clients)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...

# Backend (keep secret)
ADMIN_EMAIL=srujands87@gmail.com
ADMIN_PASSWORD=your-secure-password  # min 8 characters

# App URL (optional, for redirects)
APP_URL=http://localhost:3000
```

### Supabase Setup

1. Create a new Supabase project
2. Run `supabase/schema.sql` in the SQL Editor
3. Go to **Storage** and create two buckets:
   - `organization-logos` (public, allowed: png, jpeg, max 2MB)
   - `organization-kyc` (private, allowed: pdf, max 5MB)
4. Configure RLS policies (already included in schema)

### Admin First-Time Setup

1. Start the server (`node server.ts`)
2. Visit `/api/admin/auth/bootstrap` with:
   - Email: `srujands87@gmail.com`
   - Password: (≥8 chars)
3. Login at `/api/admin/auth/login`
4. Admin dashboard available at `/admin` route

### Hosting Options

- **Render.com**: Free tier, auto-detects node projects
- **Railway**: Easy deployment with PostgreSQL
- **Fly.io**: Full control, requires `fly.toml`
- **VPS/Heroku**: Manual deployment possible

### Known Limitations

- **Build**: Uses esbuild instead of rollup to avoid Windows native binding issues
- **Rollup dependency**: `@rolldown/binding-win32-x64-msvc` is in devDependencies but not used in build flow
- **Dark mode**: Tailwind CSS 4 configured, verify color scheme works
- **IE11**: Not supported (React 19, modern APIs)

### Development Notes

- HMR disabled during agent edits (DISABLE_HMR env var)
- TypeScript strict mode enabled (`tsc --noEmit`)
- CORS handled implicitly by Express
- All API routes under `/api/` prefix
- Static assets served from `dist/` in production

---
*Project initialized with Claude Code - Student Opportunity Roadmap*