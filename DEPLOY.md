# Deployment Guide

## Prerequisites
- **GitHub Account**: Push this code to a new repository.
- **Vercel Account**: For frontend deployment.
- **Render or Railway Account**: For backend deployment.

## Backend Deployment (Render)
1. **Push Code**: Ensure your project is pushed to GitHub.
2. **Create New Web Service**: Go to Render Dashboard -> New -> Web Service.
3. **Connect Repo**: Select your repository.
4. **Root Directory**: Set this to `server`.
5. **Build Command**: `npm install`
6. **Start Command**: `npm start`
7. **Environment Variables**:
   - `PORT`: `3001` (or let Render assign one, usually `10000`).
8. **Deploy**: Click Create Web Service.
9. **Copy URL**: Once deployed, copy the backend URL (e.g., `https://watch-party-api.onrender.com`).

## Frontend Deployment (Vercel)
1. **Create New Project**: Go to Vercel Dashboard -> Add New -> Project.
2. **Connect Repo**: Select your repository.
3. **Root Directory**: Set this to `client`.
4. **Environment Variables**:
   - Create a file `client/.env.local` or set in Vercel UI:
   - `NEXT_PUBLIC_SOCKET_URL`: The URL of your deployed backend (e.g., `https://watch-party-api.onrender.com`).
     *Note: You must update `client/hooks/useSocket.ts` to use this environment variable instead of localhost.*
5. **Deploy**: Click Deploy.

## Post-Deployment Configuration
- **Update CORS**: In `server/index.js`, update the CORS origin to allow requests *only* from your Vercel frontend domain to prevent unauthorized usage.
  ```javascript
  const io = new Server(httpServer, {
    cors: {
      origin: "https://your-watch-party.vercel.app",
      methods: ["GET", "POST"]
    }
  });
  ```

## Running Locally
1. **Server**:
   ```bash
   cd server
   npm run dev
   ```
2. **Client**:
   ```bash
   cd client
   npm run dev
   ```
3. Open `http://localhost:3000`.
