# Deploying FarmPlotter (Vercel + Render + MongoDB Atlas)

This guide covers deploying **FarmPlotter** on a completely **free tier** with persistent cloud storage:
- **Database:** MongoDB Atlas (`M0` Free Tier — 512 MB)
- **Backend API:** Render (Free Web Service running Flask + Gunicorn)
- **Frontend SPA:** Vercel (Hobby Free Tier running React/Vite static bundle)

---

## Step 1: Set Up MongoDB Atlas (Free M0)

1. Create a free account at [mongodb.com/atlas](https://www.mongodb.com/atlas) and deploy an **M0 Free** cluster.
2. Under **Database Access**, create a database user with **Read and write to any database** permissions and save its username and password.
3. Under **Network Access**, add IP address `0.0.0.0/0` (*Allow access from anywhere*, required because Render free web services use dynamic outbound IPs).
4. Click **Connect → Drivers (Python)** and copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   ```

> On first startup, `MongoRepository` automatically creates unique indexes on `id` and seeds `crop_presets` with the default crop catalog.

---

## Step 2: Deploy the Flask Backend on Render (Free)

You can deploy either via the included [`render.yaml`](../render.yaml) Blueprint (**New → Blueprint** in Render) or manually (**New → Web Service**):

- **Root Directory:** `farmplotter/backend`
- **Runtime:** Python 3
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `gunicorn wsgi:app --bind 0.0.0.0:$PORT --workers 2 --threads 4 --timeout 60`
- **Health Check Path:** `/api/v1/health`

Set these **Environment Variables** in Render:

| Variable | Value |
| :--- | :--- |
| `STORAGE_BACKEND` | `mongodb` |
| `MONGODB_URI` | Your MongoDB Atlas `mongodb+srv://...` connection string |
| `MONGODB_DB` | `farmplotter` |
| `FRONTEND_ORIGINS` | `*` initially, then your exact Vercel URL once Step 3 finishes (e.g., `https://farmplotter.vercel.app`) |

Once live, verify `https://<your-render-service>.onrender.com/api/v1/health` returns:
```json
{"status": "ok", "storage": "mongodb"}
```

---

## Step 3: Deploy the React Frontend on Vercel (Free)

1. Import your GitHub repository in [vercel.com](https://vercel.com) (**Add New → Project**).
2. Set **Root Directory** to `farmplotter/frontend` (Vercel automatically reads [`farmplotter/frontend/vercel.json`](../farmplotter/frontend/vercel.json)).
3. Add the Environment Variable:
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com`
4. Click **Deploy**.

---

## Step 4: Lock Down CORS on Render

After Vercel gives you your production URL (for example `https://farmplotter.vercel.app`):
1. Go back to Render → **Environment Variables**.
2. Set `FRONTEND_ORIGINS` to `https://farmplotter.vercel.app` (or comma-separated URLs if you also use a custom domain).
3. Save and let Render redeploy once.

---

## Operational Notes (Free Tier Behavior)

- **Cold Starts:** Render Free spins down after ~15 minutes of inactivity. The first load after sleep can take **30–60 seconds**; the Farmlands Home screen displays a banner if the backend is waking up.
- **Offline Fallback:** If the backend is unreachable, the frontend continues working against browser `localStorage` (`farmplotter:farms:v1`).
- **Authentication:** Currently `/api/v1/farms` endpoints are unauthenticated; keep your URL private or add authentication before storing sensitive layouts on a public URL.
