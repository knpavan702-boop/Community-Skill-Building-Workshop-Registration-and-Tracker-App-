# CivicCraft Commons — Backend API

Standalone Node.js + Express + SQLite REST API server for the Community Skill-Building Workshop Registration and Attendance Tracker.

## Prerequisites

- **Node.js `>= 22.14.0`** (uses built-in `node:sqlite` `DatabaseSync` and `node:crypto` `scrypt`)
- **npm** (or compatible package manager)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create your environment file:
   ```bash
   cp .env.example .env
   ```

3. Start the development server (runs on port `4000` by default):
   ```bash
   npm run dev
   ```

4. Type-check the backend source:
   ```bash
   npm run lint
   ```

## Production Deployment

1. Set environment variables in your host environment:
   - `PORT` (e.g. `4000` or platform-provided port)
   - `CORS_ORIGIN` (comma-separated list of your deployed frontend origins, e.g. `https://workshops.example.org`)
   - `JWT_SECRET` (a random secret string of 32+ characters so tokens persist across restarts)
   - `ADMIN_PASSCODE` (optional; leave empty to claim the administrator account from the UI on first boot)

2. Start the server:
   ```bash
   npm start
   ```

The SQLite database is automatically created and seeded on first run at `./data/civiccraft.db`.
