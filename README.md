Buyer Lead Intake App

A small web app to capture, list, and manage buyer leads with validation, search/filter, and CSV import/export. Built with Next.js, TypeScript, Drizzle ORM, and Zod.

Features

Create leads with validation (fullName, phone, email, budget, bhk conditional)

Paginated, searchable, and filterable lead list with SSR

View & edit leads with concurrency control and history tracking

CSV import/export with per-row validation

Ownership enforcement: users can edit/delete only their own leads

Setup
git clone https://github.com/singhal-ansh/buyer-leads-app.git
cd buyer-leads-app
npm install
cp .env.example .env
npx drizzle-kit migrate dev
npm run dev


Author: Ansh Singhal
