# CivicCraft Commons — Frontend Client

Standalone React 19 + Vite + Tailwind CSS v4 frontend application for the Community Skill-Building Workshop Registration and Attendance Tracker.

## Prerequisites

- **Node.js `>= 20`**
- Running instance of the CivicCraft Commons backend (`../backend` on port `4000` by default)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Optional: create `.env` if your backend is hosted at a custom URL:
   ```bash
   cp .env.example .env
   ```

3. Start the Vite development server (runs on `http://localhost:5173` and proxies `/api` to `http://localhost:4000`):
   ```bash
   npm run dev
   ```

4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   ```

## Production Deployment

1. If hosting the frontend on a different domain than the backend API, set `VITE_API_BASE_URL` before running `npm run build` (e.g. `VITE_API_BASE_URL="https://api.yourdomain.org"`).
2. Also add your frontend origin to `CORS_ORIGIN` on the backend server.
3. Deploy the generated `dist/` folder to any static hosting provider (Vercel, Netlify, Cloudflare Pages, Nginx, or S3).
