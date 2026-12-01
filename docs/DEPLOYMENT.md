# Deployment & Demo Guide (`DEPLOYMENT.md`)

This guide explains how to deploy and maintain the **CvSU-CEIT Employee Leave Application System** using:
- **GitHub:** `https://github.com/K-Crash/Employee-Leave-Application.git`
- **Cloud Database:** **MongoDB Atlas**
- **Full-Stack Hosting (Recommended):** **Vercel** (deploys both the React + Vite frontend from `client/dist` and the Express 4 REST API via `/api/index.js` on the same HTTPS origin)
- **Alternative Hosting:** Single Web Service on Render / Railway, or Local Classroom Demo

---

## 1. Setting Up MongoDB Atlas (Cloud Database)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create an **M0 Free Cluster** (or select your existing cluster).
2. Under **Security → Database Access**, click **Add New Database User**:
   - Authentication Method: **Password**
   - Username: `cvsu_leave_app`
   - Password: strong random alphanumeric password (least-privilege user)
   - Built-in Role: **Read and write to any database** (or scoped specifically to the `cvsu_leave_system` database for least privilege)
3. Under **Security → Network Access**, configure IP access for Vercel:
   - Because Vercel Serverless Functions run on dynamic, ephemeral outbound IP addresses, add `0.0.0.0/0` (**Allow Access from Anywhere**) in MongoDB Atlas Network Access so Vercel can connect reliably.
   - **Security Note on `0.0.0.0/0`:** Allowing connections from any IP increases network surface area; mitigate this by using a strong, unique database password, granting least-privilege permissions scoped to the application database (`cvsu_leave_system`), enforcing TLS (`mongodb+srv://`), and rotating credentials periodically.
4. Click **Clusters → Connect → Drivers**, copy the connection string, and insert your password and database name (`cvsu_leave_system`):
   ```text
   mongodb+srv://cvsu_leave_app:<YOUR_PASSWORD>@cluster0.xxxxx.mongodb.net/cvsu_leave_system?retryWrites=true&w=majority
   ```
   **Never commit this URI or any `.env` file to GitHub.**

---

## 2. Full-Stack Deployment on Vercel (GitHub Integration)

This repository includes [`vercel.json`](../vercel.json) and [`api/index.js`](../api/index.js) so **both** the React frontend (`client/dist`) and the Express 4 backend (`/api/*`) deploy together on the same HTTPS Vercel origin (eliminating cross-origin cookie issues).

### Step-by-Step Vercel Setup
1. Sign in to [Vercel](https://vercel.com/) with your **GitHub account**.
2. Click **Add New → Project** and import **`K-Crash/Employee-Leave-Application`**.
3. Verify the project settings (automatically detected from `vercel.json`):
   - **Production Branch:** `main`
   - **Root Directory:** `./`
   - **Install Command:** `npm run install:all`
   - **Build Command:** `npm run build`
   - **Output Directory:** `client/dist`
4. Open **Environment Variables** in Vercel Project Settings and add the following **Production** variables (use your own secure values — never paste secrets into source code):

| Environment Variable Name | Scope | Purpose |
|---|---|---|
| `NODE_ENV` | Production | Set to `production` |
| `MONGODB_URI` | Production | Your MongoDB Atlas `mongodb+srv://...` connection string targeting `cvsu_leave_system` |
| `SESSION_SECRET` | Production | Random string ≥ 24 characters (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `SESSION_MAX_AGE_MINUTES` | Production | Idle session timeout in minutes (e.g., `30`) |
| `CLIENT_ORIGIN` | Production | Your deployed Vercel HTTPS URL (e.g., `https://employee-leave-application.vercel.app`) |
| `ALLOW_SELF_REGISTRATION` | Production | `true` (allows employees with `@cvsu.edu.ph` emails to self-register for admin verification) |
| `MAX_UPLOAD_MB` | Production | `5` |

5. Click **Deploy**. Vercel will install dependencies, build `client/dist`, bundle `api/index.js`, and publish your HTTPS production URL.
6. **Automatic Deployments:** Every subsequent `git push origin main` triggers an automatic Vercel production build and deployment.

### Seeding Initial Leave Types & Admin Account in MongoDB Atlas
Once your Atlas cluster is configured, run the idempotent seed script once from your local terminal pointing `MONGODB_URI` at your Atlas URI:
```powershell
$env:MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>/cvsu_leave_system?retryWrites=true&w=majority"
$env:NODE_ENV="development"
npm run seed
```
*(Or pass `-- --force` when `NODE_ENV=production`.)*

---

## 3. Ephemeral Upload Storage Note on Serverless Hosts

On Vercel Serverless Functions, the deployment filesystem is read-only; [`server/src/middleware/upload.js`](../server/src/middleware/upload.js) automatically stores uploaded supporting documents in `os.tmpdir()` (`/tmp/cvsu-leave-uploads`) when `process.env.VERCEL` is set. Because `/tmp` is ephemeral across cold starts, permanent cloud storage of uploaded PDFs/images in long-term production would require integrating cloud object storage (such as Vercel Blob or AWS S3).

---

## 4. Local Classroom / Development Demo

1. Ensure local MongoDB is running (`mongodb://127.0.0.1:27017/cvsu_leave_system`) or set `MONGODB_URI` in `server/.env` to your MongoDB Atlas URI.
2. Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`.
3. Run:
   ```bash
   npm run install:all
   npm run seed
   npm run dev
   ```
4. Open `http://localhost:5173`.
