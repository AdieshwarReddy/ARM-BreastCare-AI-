# Deployment Guide

This guide covers deploying both the **FastAPI ML Backend** and the **React Vite Frontend** to modern cloud hosting platforms.

---

## 1. Local Run Instructions (Development)

### Step 1: Run FastAPI Backend
```bash
cd backend
# Create virtual environment (optional but recommended)
python -m venv venv
venv\Scripts\activate   # On Windows
# source venv/bin/activate # On Linux/macOS

pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- API Docs will be live at: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/health`

### Step 2: Run React Frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
- Web Application will be live at: `http://localhost:5173/`

---

## 2. Docker Deployment (Backend)

The backend comes with an optimized multi-stage Docker container with non-root security:

```bash
cd backend
docker build -t breast-cancer-api .
docker run -p 8000:8000 -e PORT=8000 breast-cancer-api
```

---

## 3. Production Deployment: Render / Railway (Backend)

### Render (Web Service)
1. Link your GitHub repository to [Render](https://render.com/).
2. Create a new **Web Service**.
3. Set **Root Directory**: `backend`
4. Set **Environment**: `Python 3`
5. Set **Build Command**: `pip install -r requirements.txt`
6. Set **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
7. Add Environment Variables:
   - `CORS_ORIGINS`: `https://your-frontend-domain.vercel.app`

---

## 4. Production Deployment: Vercel / Netlify (Frontend)

### Vercel
1. Link your GitHub repository to [Vercel](https://vercel.com/).
2. Set **Root Directory**: `frontend`
3. Framework Preset: **Vite**
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Add Environment Variables:
   - `VITE_API_URL`: `https://your-backend-service.onrender.com`
   - `VITE_SUPABASE_URL`: `https://your-supabase.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: `<your-anon-key>`
7. Click **Deploy**.
