# Hospital Recruitment and Talent Pipeline Platform

A production-ready, fully containerized Next.js (App Router) application with TypeScript and PostgreSQL.

## Stack

- **Framework:** Next.js 14 (App Router) with TypeScript
- **Database & ORM:** PostgreSQL using Prisma ORM
- **Styling:** Tailwind CSS with shadcn/ui components
- **State/Forms:** React Hook Form with Zod validation
- **Containerization:** Docker + docker-compose
- **i18n:** Middleware-based sub-path routing (English / Nepali)

## Getting Started

### Prerequisites

- Docker Desktop (or Docker Engine + Docker Compose)

### Run with Docker Compose

```bash
docker-compose up --build
```

This will:
1. Start a PostgreSQL 16 container with persistent volume
2. Build and start the Next.js app in production mode
3. Run Prisma migrations automatically via the app startup
4. Seed the database with sample data

### Local Development (without Docker)

1. Install dependencies:
```bash
npm install
```

2. Copy environment variables:
```bash
cp .env.example .env
```

3. Start PostgreSQL (ensure it's running on port 5432 with the credentials from `.env`)

4. Run migrations and seed:
```bash
npx prisma migrate dev --name init
npm run db:seed
```

5. Start the development server:
```bash
npm run dev
```

## Application Structure

### Public Portal
- `/[locale]/` - Home page
- `/[locale]/jobs` - Job board with filters (Department, Level, Type)
- `/[locale]/jobs/[slug]` - Job detail page
- `/[locale]/jobs/[slug]/apply` - Application form with CV upload (PDF/DOCX, max 5MB)

### Admin Dashboard
- `/[locale]/admin` - Dashboard with stats
- `/[locale]/admin/departments` - Department CRUD
- `/[locale]/admin/jobs` - Job CRUD with localized fields
- `/[locale]/admin/applications` - Application viewer with status management

## i18n

The application supports two languages via sub-path routing:
- **English:** `/en/jobs`
- **Nepali:** `/ne/jobs`

Database fields are localized with `_en` and `_ne` suffixes to prevent translation drift.

## Prisma Schema

Key models:
- **Department** - Localized names and descriptions
- **Job** - Localized content with level, status, and talent pool flag
- **Application** - Applicant info, CV URL, cover letter, and status

## File Upload

CV uploads are stored in `/public/uploads` with a server action that validates:
- File size <= 5MB
- File type: PDF or DOCX only

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run db:migrate` - Run Prisma migrations
- `npm run db:seed` - Seed database with sample data
- `npm run db:studio` - Open Prisma Studio
