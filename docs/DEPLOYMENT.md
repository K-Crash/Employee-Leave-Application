# Deployment & Demo Guide (`DEPLOYMENT.md`)

This guide explains three ways to deploy or demonstrate the **CvSU-CEIT Employee Leave Application System**:
- **Option A (Recommended for Cloud Hosting):** Single Web Service on **Render** or **Railway** + **MongoDB Atlas**
- **Option B:** Separate Frontend (**Vercel / Netlify**) + Backend (**Render / Railway**)
- **Option C:** Local Evaluation / Classroom Demo

---

## 1. Setting Up MongoDB Atlas (Cloud Database)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and click **Create** → **M0 Free Cluster**.
2. Under **Security → Database Access**, click **Add New Database User**:
   - Authentication Method: **Password**
   - Username: `cvsu_leave_app`
   - Password: generate a strong alphanumeric password
   - Built-in Role: **Read and write to any database**
3. Under **Security → Network Access**, click **Add IP Address**:
   - For local testing, click **Add Current IP Address**.
   - For cloud hosting (Render/Railway), allow `0.0.0.0/0` (or the host's outbound IP ranges).
4. Click **Clusters → Connect → Drivers**, copy the connection string, and replace `<password>` and the database name:
   ```
   mongodb+srv://cvsu_leave_app:<password>@cluster0.xxxxx.mongodb.net/cvsu_leave_system?retryWrites=true&w=majority
   ```

---

## 2. Option A (Recommended): Single Service on Render or Railway

In production (`NODE_ENV=production`), the Express server automatically serves the compiled React static bundle from `client/dist` and falls back to `client/dist/index.html` for client-side routes. Running both frontend and API on the **same origin** eliminates cross-site cookie (`SameSite=None`) browser restrictions.

### Render / Railway Configuration
- **Root Directory:** `./` (repository root)
- **Build Command:**
  ```bash
  npm run install:all && npm run build
  ```
- **Start Command:**
  ```bash
  npm start
  ```
- **Environment Variables:**
  | Variable | Value |
  |---|---|
  | `NODE_ENV` | `production` |
  | `PORT` | `5000` (or injected by host) |
  | `MONGODB_URI` | Your MongoDB Atlas URI |
  | `SESSION_SECRET` | A 64-character random hex string (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
  | `SESSION_MAX_AGE_MINUTES` | `30` |
  | `CLIENT_ORIGIN` | Your deployed URL (e.g., `https://cvsu-leave-system.onrender.com`) |
  | `ALLOW_SELF_REGISTRATION` | `true` |
  | `MAX_UPLOAD_MB` | `5` |

### Seeding Demo Data on Cloud
Run once from your local terminal pointing at the Atlas URI (with `--force` if `NODE_ENV=production`):
```bash
npm run seed -- --force
```

---

## 3. Option B: Split Hosting (Vercel/Netlify Client + Render API)

If the React client and Express API are hosted on different domains:
1. Set `VITE_API_URL=https://your-api-service.onrender.com` in Vercel/Netlify environment variables before building the client.
2. Set `CLIENT_ORIGIN=https://your-frontend.vercel.app` on the Express server.
3. Ensure `app.set('trust proxy', 1)` is active (enabled automatically when `NODE_ENV=production` in `server/src/app.js`).
4. Update the session cookie in `server/src/config/session.js` to `sameSite: 'none'` and `secure: true` so modern browsers send the session cookie across origins over HTTPS.

---

## 4. Option C: Local Classroom / Panel Demo

1. Ensure local MongoDB service is running (`mongodb://127.0.0.1:27017/cvsu_leave_system`).
2. Copy `server/.env.example` to `server/.env`.
3. Install dependencies, seed demo accounts, and start both servers:
   ```bash
   npm run install:all
   npm run seed
   npm run dev
   ```
4. Open `http://localhost:5173` in Chrome/Edge.
5. Use Chrome DevTools (`F12` → Toggle Device Toolbar `Ctrl+Shift+M`) to demonstrate both **Desktop (1280 px)** and **Mobile (375 px)** layouts, and press `Ctrl+P` on `/admin/reports` to demonstrate the official CvSU-CEIT printed report letterhead.

---

## 5. Ephemeral Filesystem Note for Uploaded Documents

Free-tier container hosts (such as Render Free or Railway ephemeral containers) reset local disk storage on redeploy. Because supporting documents are stored in `server/uploads/`, uploaded files on ephemeral containers will not persist across container rebuilds unless a persistent disk volume is mounted at `/opt/render/project/src/server/uploads` or an S3-compatible object store is configured in future iterations.
