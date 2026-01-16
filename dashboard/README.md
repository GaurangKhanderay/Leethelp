# LeetHelp Dashboard

A modern, real-time dashboard for tracking coding progress with intelligent hints and analytics.

## Features

- **Authentication**: Magic link and Google OAuth via Supabase
- **Real-time Stats**: Live progress tracking with animated counters
- **Recent Activity**: Stream of user actions with timestamps
- **Extension Integration**: Connect Chrome extension for automatic sync
- **Responsive Design**: Beautiful UI with Framer Motion animations
- **Dark Theme**: Glassmorphism design with gradient backgrounds

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript
- **Styling**: Tailwind CSS, Framer Motion
- **Backend**: Supabase (Auth, Database, Realtime)
- **Database**: PostgreSQL with Row Level Security
- **Deployment**: Vercel

## Setup

1. **Install dependencies**
   ```bash
   cd dashboard
   npm install
   ```

2. **Configure environment**
   ```bash
   cp env.example .env.local
   ```
   Fill in your Supabase credentials:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

3. **Set up database**
   - Run the SQL schema in `../supabase/schema.sql` in your Supabase SQL editor
   - Enable Row Level Security policies
   - Configure authentication providers (Email, Google)

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Deploy to Vercel**
   ```bash
   npm run build
   vercel --prod
   ```

## API Endpoints

- `GET /api/stats` - Get user statistics and recent activity
- `POST /api/events` - Record user events (attempts, solves, hints)
- `GET /auth/callback` - Handle OAuth callbacks

## Database Schema

- `profiles` - User profiles extending auth.users
- `problems` - LeetCode problems library
- `events` - User actions (attempts, solves, hints)
- `daily_user_stats` - Aggregated daily statistics
- `user_achievements` - User achievements and streaks

## Extension Integration

The dashboard provides a connection flow for the Chrome extension:

1. User clicks "Connect Extension" on dashboard
2. Generates a unique connection code
3. User enters code in extension options
4. Extension stores authentication token
5. Events sync automatically to backend

## Development

- Uses App Router (Next.js 14)
- Server components for data fetching
- Client components for interactivity
- Real-time updates via Supabase subscriptions
- Type-safe with TypeScript and Zod validation
