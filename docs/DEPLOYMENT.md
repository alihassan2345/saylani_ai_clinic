# Deployment Guide

This guide covers deploying the AI Clinic Management System to production environments.

## Prerequisites

- Node.js 18+ installed
- MongoDB Atlas account (or self-hosted MongoDB)
- Cloudinary account (for file uploads)
- Gemini API key (for AI features)
- GitHub account
- Vercel account (for frontend)
- Render/Railway account (for backend)

---

## Environment Variables Setup

### Backend (.env)

```env
# Server
PORT=5000
NODE_ENV=production

# Database (MongoDB Atlas)
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/ai_clinic?retryWrites=true&w=majority

# JWT
JWT_SECRET=your_super_secure_jwt_secret_min_32_chars
JWT_EXPIRE=7d
JWT_REFRESH_SECRET=your_refresh_secret_min_32_chars
JWT_REFRESH_EXPIRE=30d

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# AI (Gemini)
GEMINI_API_KEY=your_gemini_api_key

# Frontend URL (for CORS)
FRONTEND_URL=https://your-app.vercel.app

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Frontend (.env)

```env
VITE_API_URL=https://your-api.onrender.com/api
VITE_APP_NAME=AI Clinic Manager
VITE_APP_ENV=production
VITE_ENABLE_AI_FEATURES=true
```

---

## Backend Deployment (Render)

### Step 1: Prepare Repository

1. Push your code to GitHub:
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/saylani-ai-clinic.git
git push -u origin main
```

### Step 2: Create Render Account

1. Go to [render.com](https://render.com)
2. Sign up/Login with GitHub
3. Click "New +" → "Web Service"

### Step 3: Configure Web Service

| Setting | Value |
|---------|-------|
| Name | ai-clinic-backend |
| Region | Choose closest to your users |
| Branch | main |
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | Free (or paid for production) |

### Step 4: Add Environment Variables

In Render dashboard → Environment → Add variables from your `.env` file.

### Step 5: Deploy

Click "Create Web Service" and wait for deployment.

### Alternative: Railway

1. Go to [railway.app](https://railway.app)
2. Connect GitHub repository
3. Select the `backend` folder as root
4. Add environment variables
5. Deploy

---

## Frontend Deployment (Vercel)

### Step 1: Create Vercel Account

1. Go to [vercel.com](https://vercel.com)
2. Sign up/Login with GitHub

### Step 2: Import Project

1. Click "Add New..." → "Project"
2. Import your GitHub repository
3. Configure:

| Setting | Value |
|---------|-------|
| Framework Preset | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

### Step 3: Add Environment Variables

In Vercel dashboard → Settings → Environment Variables:

```
VITE_API_URL=https://your-backend.onrender.com/api
VITE_APP_NAME=AI Clinic Manager
```

### Step 4: Deploy

Click "Deploy" and wait for build to complete.

---

## MongoDB Atlas Setup

### Step 1: Create Cluster

1. Go to [mongodb.com/cloud/atlas](https://mongodb.com/cloud/atlas)
2. Create free cluster (M0)
3. Choose region closest to your backend

### Step 2: Configure Access

1. **Database Access**: Create database user with read/write permissions
2. **Network Access**: Add `0.0.0.0/0` (allow from anywhere) or specific IPs

### Step 3: Get Connection String

1. Click "Connect" → "Connect your application"
2. Copy connection string
3. Replace `<password>` with your user password
4. Add to backend `.env` as `MONGO_URI`

---

## Cloudinary Setup

### Step 1: Create Account

1. Go to [cloudinary.com](https://cloudinary.com)
2. Sign up for free account

### Step 2: Get Credentials

1. Dashboard → Settings
2. Copy: Cloud Name, API Key, API Secret
3. Add to backend `.env`

### Step 3: Create Upload Folder

In Cloudinary dashboard, create folder `ai_clinic_uploads`

---

## Gemini API Setup

### Step 1: Get API Key

1. Go to [makersuite.google.com](https://makersuite.google.com/app/apikey)
2. Sign in with Google account
3. Create API key
4. Add to backend `.env` as `GEMINI_API_KEY`

---

## Post-Deployment Checklist

### Backend

- [ ] Health check endpoint responds: `https://your-api.com/api/health`
- [ ] Database connection successful
- [ ] CORS configured for frontend URL
- [ ] File uploads working (Cloudinary)
- [ ] AI features working (Gemini)
- [ ] Rate limiting active

### Frontend

- [ ] App loads without errors
- [ ] API calls reaching backend
- [ ] Authentication working
- [ ] File uploads working
- [ ] Charts rendering correctly
- [ ] Responsive design working

### Security

- [ ] All secrets in environment variables
- [ ] HTTPS enabled (automatic on Vercel/Render)
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input validation working

---

## Custom Domain Setup

### Vercel (Frontend)

1. Go to Project Settings → Domains
2. Add your domain: `clinic.yourdomain.com`
3. Configure DNS as instructed
4. SSL is automatic

### Render (Backend)

1. Go to Settings → Custom Domain
2. Add your domain: `api.yourdomain.com`
3. Configure DNS CNAME record
4. SSL is automatic

---

## Monitoring & Logs

### Render Logs

```bash
# View logs in Render dashboard
# Or use CLI:
render logs -f -s your-service-name
```

### Vercel Logs

```bash
# View logs in Vercel dashboard
# Or use CLI:
vercel logs your-deployment-url
```

### MongoDB Logs

Check Atlas dashboard → Clusters → Logs

---

## Backup Strategy

### Database Backups

1. **MongoDB Atlas**: Enable automated backups (M10+ plans)
2. **Manual Export**: 
```bash
mongodump --uri="your_mongo_uri" --out=./backup
```

### Code Backups

- Regular Git commits to GitHub
- Tag releases: `git tag -a v1.0.0 -m "Release v1.0.0"`

---

## Scaling Considerations

### When to Upgrade

| Metric | Threshold | Action |
|--------|-----------|--------|
| Response Time | > 500ms | Upgrade backend plan |
| Memory Usage | > 80% | Upgrade backend plan |
| Database Size | > 500MB | Upgrade MongoDB plan |
| Concurrent Users | > 100 | Add caching layer |

### Optimization Tips

1. **Caching**: Add Redis for session/cache
2. **CDN**: Use Cloudinary CDN for images
3. **Database Indexes**: Ensure proper indexes on queries
4. **Code Splitting**: Frontend already configured
5. **Compression**: Enable gzip on server

---

## Troubleshooting

### Common Issues

**CORS Errors**
```
Solution: Check FRONTEND_URL in backend .env matches your Vercel URL
```

**Database Connection Failed**
```
Solution: 
1. Check MONGO_URI format
2. Verify IP whitelist in Atlas
3. Check database user permissions
```

**AI Features Not Working**
```
Solution:
1. Verify GEMINI_API_KEY is set
2. Check API quota in Google AI Studio
3. Review backend logs for errors
```

**File Upload Fails**
```
Solution:
1. Verify Cloudinary credentials
2. Check file size limits
3. Review Cloudinary dashboard for errors
```

---

## Support

For issues:
1. Check application logs first
2. Review API documentation
3. Check environment variables
4. Contact support team

---

## Cost Estimate (Monthly)

| Service | Free Tier | Paid (Production) |
|---------|-----------|-------------------|
| Vercel Frontend | ✅ Free | $20/pro |
| Render Backend | ✅ Free (750hrs) | $7/basic |
| MongoDB Atlas | ✅ 512MB | $9+/M10 |
| Cloudinary | ✅ 25GB | $89+/Plus |
| Gemini AI | ✅ Free quota | Pay per use |

**Total (Free)**: $0/month (with limitations)
**Total (Production)**: ~$50-100/month
