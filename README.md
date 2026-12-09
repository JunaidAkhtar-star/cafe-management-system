# Mootku Cafe & Resto — Smart Café Management & Ordering Platform

A production-ready, full-stack SaaS Café Management System crafted for **Mootku Cafe & Resto** (*"Food For Every Mood"*, Niladri Vihar, Bhubaneswar), featuring its official panda-chef logo, an integrated customer ordering system, real-time kitchen display, POS, table reservations, loyalty rewards, and comprehensive role-based administration.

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

### 1. Seed Realistic Café Data
```bash
npm run seed
```

### 2. Run Both Servers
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
