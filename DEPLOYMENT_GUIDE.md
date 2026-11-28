# Student Opportunity Roadmap - Deployment Guide

## Project Overview
This is a React + Express + Supabase application for managing student opportunities, organizations, and roadmaps.

## Prerequisites

### 1. Supabase Project
- Create a free Supabase project at [supabase.com](https://supabase.com)
- Go to **Project Settings → API** and note:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

### 2. Environment Configuration
Copy `.env.example` to `.env` and set your values:

```bash
cp .env.example .env
```

Edit `.env`:
```env
# Supabase Project Configuration (Frontend-Safe Public Values)
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY="your-public-anon-key"

# Server-Side Admin Configuration (Keep private — never prefix with VITE_)
ADMIN_EMAIL="srujands87@gmail.com"
ADMIN_PASSWORD="your-secure-password"  # Set a strong password (≥8 chars)

# APP_URL: The URL where this app is hosted
APP_URL="http://localhost:3000"  # or your production URL
```

## Local Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000`

### 3. Supabase Setup
Run the schema SQL:
1. Go to Supabase Dashboard → **SQL Editor**
2. Click **New Query**
3. Paste and run `supabase/schema.sql`
4. This creates tables, RLS policies, and triggers

### 4. Storage Buckets
The schema creates two storage buckets:
- `organization-logos` (public, for organization logos)
- `organization-kyc` (private, for KYC PDFs)

Go to **Storage → Buckets** in Supabase and ensure these exist.

## Production Build

### ⚠️ Known Build Issue on Windows

Vite 8 uses `@rolldown/binding-win32-x64-msvc` for building, which fails on Windows with:
> "Cannot find native binding. npm has a bug related to optional dependencies"

This project's `vite.config.ts` includes esbuild configuration for the dev server, but the build step still uses rolldown by default.

### Option 1: Use esbuild via Environment Variable (Recommended)

Set `VITE_ROLLUP=false` to skip rollup and use esbuild directly:

```bash
VITE_ROLLUP=false npm run build
```

Or in PowerShell:
```powershell
$env:VITE_ROLLUP=false; npm run build
```

This tells Vite to use esbuild instead of rolldown/rollup for the build step, avoiding the Windows native binding issue.

### Option 2: Manual esbuild Build

If the environment variable approach doesn't work, build manually with esbuild:

```bash
npx esbuild src/main.tsx \
  --bundle \
  --platform=browser \
  --format=esm \
  --jsx=automatic \
  --jsx-import-source=@react \
  --define:process.env.NODE_ENV="production" \
  --drop=console,debugger \
  --outfile=dist/assets/index.js
```

Then copy static assets:

```bash
mkdir -p dist/src/assets
cp -r src/assets/* dist/src/assets/
```

Or using PowerShell:
```powershell
Copy-Item -Path "src/assets/*" -Destination "dist/src/assets/" -Recurse
```

### Option 3: Verify Vite Config

The `vite.config.ts` includes esbuild options (lines 18-22) that configure the dev server. For the build step, you may need to ensure the esbuild target is set correctly. The config includes:

```typescript
esbuild: {
  jsx: 'automatic',
  jsxImportSource: '@react',
  drop: ['console', 'debugger'],
}
```

These settings are applied when Vite uses esbuild for building (via `VITE_ROLLUP=false` or Vite 8+ auto-detection).

## Production Deployment

### Option 1: Render.com (Free Tier)

1. **Create a new Web Service** on Render
2. **Connect your GitHub repository**
3. **Build Command**: `npm install && npm run build`
4. **Start Command**: `node server.ts`
5. **Environment Variables** in Render dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD`
   - `NODE_ENV=production`

### Option 2: Railway

1. **Create a new project** on Railway
2. **Add PostgreSQL** service (Supabase provides this, or use Railway's)
3. **Add Node service** pointing to your repo
4. **Set environment variables** in Railway dashboard
5. Railway will auto-detect the `start` script from `package.json`

### Option 3: Fly.io

1. **Create fly.toml**:
```toml
app = "student-opportunity-roadmap"
primary_region = "ord"

[build]
  command = "npm install && npm run build"
  Dockerfile = "Dockerfile"

[env]
  VITE_SUPABASE_URL = "your-supabase-url"
  VITE_SUPABASE_ANON_KEY = "your-anon-key"
  ADMIN_EMAIL = "srujands87@gmail.com"
  ADMIN_PASSWORD = "your-password"

[[services]]
  port = 3000
  process.internal.autoStart = true
```

2. **Deploy**: `fly launch` then `fly deploy`

### Option 4: VPS/Manual Deployment

1. **Build the project**: `VITE_ROLLUP=false npm run build`
2. **Set up Supabase** with the schema
3. **Configure environment variables** on your server
4. **Start the server**: `node server.ts`
5. **Serve the dist folder** if needed

## Admin Setup (First Run)

On first run, the admin password needs to be set:

1. Start the server
2. Visit `http://your-domain:3000/api/admin/auth/bootstrap`
3. Use email: `srujands87@gmail.com`
4. Set a password (≥8 characters)
5. The admin token will be returned

Then login at `http://your-domain:3000/api/admin/auth/login` with the same credentials.

## Features Enabled After Deployment

- ✅ Student registration and profile management
- ✅ Organization registration and KYC management
- ✅ Opportunity listing and filtering
- ✅ Save opportunities to personal roadmap
- ✅ Admin dashboard with verification capabilities
- ✅ Contact form submissions
- ✅ Roadmap generation

## Troubleshooting

### Build Issues
- Set `VITE_ROLLUP=false` to use esbuild instead of rolldown
- If that fails, use the manual esbuild build commands above
- Ensure `esbuild` is in devDependencies (it is: `"esbuild": "^0.25.0"`)

### Supabase RLS Issues
- Make sure the schema.sql has been run completely
- Check that storage buckets `organization-logos` and `organization-kyc` exist
- Verify RLS policies are enabled

### Admin Authentication
- ADMIN_PASSWORD must be set in environment variables
- ADMIN_EMAIL defaults to `srujands87@gmail.com` if not set
- First-run setup happens at `/api/admin/auth/bootstrap`

### Common Issues
- **CORS**: The Express server handles CORS implicitly; ensure your frontend domain is allowed
- **Supanon Key**: Make sure `VITE_SUPABASE_ANON_KEY` is correct and the project is public
- **Password not working**: Ensure ADMIN_PASSWORD is set and has ≥8 characters

---
*Generated for Student Opportunity Roadmap project*