# Mootku Cafe & Resto — Smart Café Management & Ordering Platform

A production-ready, full-stack SaaS Café Management System crafted for **Mootku Cafe & Resto** (*"Food For Every Mood"*, Niladri Vihar, Bhubaneswar), featuring its official panda-chef logo, an interactive multi-palette theme studio, Dark/Light mode, real-time **Socket.IO** order synchronization, **Touch POS**, **Kitchen Display System (KDS)**, **Digital QR Table Ordering**, **Inventory + Recipe Auto-Deduction**, and **Recharts Analytics**.

---

## Café Branding & Details
- **Name**: Mootku Cafe & Resto
- **Tagline**: Food For Every Mood
- **Logo**: `/frontend/public/images/mootku-logo.png` (from `mootkucafe.com`)
- **Address**: 1st Floor, ATM Square, 311/2610, Niladri Vihar, Chandrasekharpur, Bhubaneswar, Odisha 751016
- **Opening Hours**: 11:00 AM – 11:00 PM (Monday – Sunday)
- **Contact**: `+91 79780 49569` / `+91 77610 34280` | `mootkucafe@gmail.com`

---

## Quick Start (Local Development)

### 1. Configure Environment Variables

**Backend (`backend/.env`):** copy from `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/mootku-cafe?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-strong-64-char-random-secret-key
JWT_EXPIRES_IN=7d
```

**Frontend (`frontend/.env.local`):** copy from `frontend/.env.example`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
```

### 2. Seed Realistic Café Data
```bash
npm run seed
```

### 3. Run Both Servers
```bash
npm run dev
```
- Frontend: `http://localhost:3000`
- Backend API & Socket.IO: `http://localhost:5000`

---

## Demo Login Credentials (Seeded)

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@mootkucafe.com` | `MootkuAdmin@123` | `/admin` |
| **Café Manager** | `manager@mootkucafe.com` | `MootkuStaff@123` | `/admin` |
| **Cashier / POS** | `cashier@mootkucafe.com` | `MootkuStaff@123` | `/pos` |
| **Waiter / Captain** | `waiter@mootkucafe.com` | `MootkuStaff@123` | `/pos` |
| **Kitchen Chef** | `chef@mootkucafe.com` | `MootkuStaff@123` | `/kitchen` |
| **Customer (Gold)** | `aarav@example.com` | `Customer@123` | `/profile` |
