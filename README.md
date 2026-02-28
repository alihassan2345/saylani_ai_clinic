# 🏥 AI-Powered Clinic Management SaaS Platform

A comprehensive MERN stack application for digitizing clinic operations with AI-powered diagnosis assistance, appointment management, and prescription system.

## 🚀 Features

### Core Features
- **Authentication & Authorization** - JWT-based secure login with Role-Based Access Control (RBAC)
- **Patient Management** - Complete CRUD operations with medical history timeline
- **Appointment Management** - Book, cancel, update status with doctor schedule view
- **Prescription System** - Generate prescriptions with PDF download capability
- **Medical History Timeline** - Track appointments, diagnoses, and prescriptions

### AI Features
- **Smart Symptom Checker** - AI-powered diagnosis suggestions using Gemini API
- **Prescription Explanation** - Generate patient-friendly explanations
- **Risk Flagging** - Detect high-risk patterns and chronic symptoms
- **Predictive Analytics** - Disease trends and patient load forecasts

### SaaS Features
- **Free Plan** - Limited patients, basic features
- **Pro Plan** - Unlimited patients, AI features, advanced analytics

### User Roles
- **Admin** - Full system access, analytics, subscription management
- **Doctor** - Patient management, prescriptions, AI diagnosis
- **Receptionist** - Appointments, patient registration
- **Patient** - View appointments, prescriptions, medical history

## 🛠️ Tech Stack

### Backend
- Node.js + Express.js
- MongoDB + Mongoose
- JWT for authentication
- Bcryptjs for password hashing
- Cloudinary for file uploads
- Gemini AI API

### Frontend
- React.js (Vite)
- React Router DOM
- Context API for state management
- Axios for API calls
- Recharts for analytics
- Tailwind CSS for styling

## 📁 Project Structure

```
saylani_ai_clinic_grand_hackathon/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── public/
└── docs/
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- MongoDB Atlas account or local MongoDB
- Gemini API key (optional for AI features)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd saylani_ai_clinic_grand_hackathon
```

2. **Install backend dependencies**
```bash
cd backend
npm install
```

3. **Configure backend environment**
```bash
# Create .env file in backend folder
cp .env.example .env
# Edit .env with your credentials
```

4. **Install frontend dependencies**
```bash
cd ../frontend
npm install
```

5. **Configure frontend environment**
```bash
# Create .env file in frontend folder
cp .env.example .env
```

6. **Run both backend and frontend**
```bash
# From root directory
npm run dev
```

Or run separately:
```bash
# Backend (port 5000)
cd backend && npm run dev

# Frontend (port 5173)
cd frontend && npm run dev
```

## 🔐 Environment Variables

### Backend (.env)
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/ai_clinic
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d
NODE_ENV=development
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
GEMINI_API_KEY=your_gemini_api_key
FRONTEND_URL=http://localhost:5173
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=AI Clinic Manager
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Patients
- `GET /api/patients` - Get all patients
- `GET /api/patients/:id` - Get patient by ID
- `POST /api/patients` - Create patient
- `PUT /api/patients/:id` - Update patient
- `DELETE /api/patients/:id` - Delete patient

### Appointments
- `GET /api/appointments` - Get all appointments
- `POST /api/appointments` - Create appointment
- `PUT /api/appointments/:id` - Update appointment
- `DELETE /api/appointments/:id` - Cancel appointment

### Prescriptions
- `GET /api/prescriptions` - Get all prescriptions
- `POST /api/prescriptions` - Create prescription
- `GET /api/prescriptions/:id` - Get prescription
- `GET /api/prescriptions/:id/pdf` - Download PDF

### AI Diagnosis
- `POST /api/diagnosis/symptom-checker` - Get AI diagnosis
- `POST /api/diagnosis/explain` - Explain prescription
- `POST /api/diagnosis/risk-assess` - Assess risk level

### Analytics
- `GET /api/analytics/dashboard` - Get dashboard stats
- `GET /api/analytics/trends` - Get trend data

## 🎭 User Roles & Permissions

| Feature | Admin | Doctor | Receptionist | Patient |
|---------|-------|--------|--------------|---------|
| View All Patients | ✅ | ✅ | ✅ | ❌ |
| Manage Patients | ✅ | ✅ | ✅ | ❌ |
| View Appointments | ✅ | ✅ | ✅ | Own only |
| Manage Appointments | ✅ | ✅ | ✅ | ❌ |
| Create Prescriptions | ❌ | ✅ | ❌ | ❌ |
| View Prescriptions | ✅ | ✅ | ❌ | Own only |
| AI Features | ✅ | ✅ | ❌ | ❌ |
| Analytics Dashboard | ✅ | ✅ | ❌ | ❌ |
| Subscription Mgmt | ✅ | ❌ | ❌ | ❌ |

## 📊 Subscription Plans

### Free Plan
- Up to 50 patients
- Basic appointment management
- No AI features
- Basic analytics

### Pro Plan
- Unlimited patients
- Full AI features
- Advanced analytics
- Priority support

## 🚀 Deployment

### Backend (Render/Railway)
1. Push code to GitHub
2. Connect repository to Render
3. Set environment variables
4. Deploy

### Frontend (Vercel/Netlify)
1. Push code to GitHub
2. Connect repository to Vercel
3. Set environment variables
4. Deploy

## 📝 License

This project is created for the Saylani AI Clinic Grand Hackathon.

## 👥 Team

Built with ❤️ for the Saylani AI Clinic Grand Hackathon
