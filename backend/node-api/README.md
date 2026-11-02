# KINECTRA LABS — Node.js Express API & Speech Synthesis Service

## Overview
This service provides athlete authentication, session history persistence, pro signature movement benchmarks, and Dynamic Time Warping (DTW) calculations.

## Port & Environment
- **Default Port**: `8085`
- **Environment Variables**:
  - `PORT=8085`
  - `NODE_ENV=development`
  - `DATABASE_URL=postgresql://...` (falls back to in-memory/local JSON if unset)
  - `RIME_API_KEY=...` (optional for generative speech synthesis)

## Running the Service
```bash
cd backend/node-api
npm install
npm run dev # or node --enable-source-maps ./dist/index.mjs
```
