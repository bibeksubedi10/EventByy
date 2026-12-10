# EventBy — Event management and digital ticketing

Full-stack event platform built with **React (Vite)**, **Node.js/Express**, **MySQL** through **Prisma**, and Socket.IO. It supports attendee, organizer and administrator roles, online ticket payment through the **eSewa UAT sandbox**, QR tickets, and single-use ticket validation.

## Project layout

```
eventby/
├── backend/             Express API, Prisma schema/migrations, eSewa UAT checkout bridge, uploads
│   ├── scripts/         eSewa UAT verification tool (npm run esewa:test)
│   └── uploads/         event banners, QR tickets and profile photos (runtime data)
├── frontend/            React + Vite single-page app
├── start-eventby.bat    one-click local startup for Windows
└── README.md
```

## Features

- JWT authentication with attendee, organizer and admin roles
- Organizer event management, admin approval, category management and analytics
- Event discovery with search, filters, sorting and pagination
- Seat reservation with live Socket.IO seat-count updates
- **eSewa UAT payment** end to end: signed checkout, callback signature verification, status-API double check, and a reconciliation job that releases expired reservations
- QR tickets generated per booking; organizer validation by camera scan, photo upload, or manual ticket ID (browser-independent `jsQR` decoder)
- Profile photos: users can upload their own display picture (organizer and attendee)
- Persistent wishlist, notifications, bookings and tickets in MySQL

## Quick start (Windows)

1. Start MySQL (e.g. XAMPP Control Panel → **Start** on MySQL).
2. Double-click **`start-eventby.bat`** in this folder. It starts the API on port 5000, the web app on port 5173, and opens the browser.
3. Open `http://localhost:5173`. API health: `http://localhost:5000/api/health`.

Manual startup (two terminals):

```sh
cd backend
npm run dev
```
```sh
cd frontend
npm run dev
```

Dependencies are intentionally not committed. On a fresh machine run `npm ci` in both folders first.

## eSewa UAT sandbox

All payment settings live in `backend/.env`: `ESEWA_MERCHANT_CODE=EPAYTEST`, the UAT form URL (`https://rc.esewa.com.np/api/epay/main/v2/form`), the status URL and shared sandbox secret key. **No real money moves in UAT.**

Test wallet credentials (published by eSewa):

| Field | Value |
| --- | --- |
| eSewa ID | `9711111111` (also `...112`, `...113`) |
| Password | `Nepal@123` |
| Token | `123456` |

`npm run esewa:test` in `backend/` generates a standalone UAT test page; `npm run esewa:test -- --status <uuid> <amount>` queries the transaction status. The locally served checkout bridge exists because eSewa's UAT SPA host serves an outdated API — it proxies the SPA's calls to the live UAT API host.

## Configuration

- `backend/.env`: `DATABASE_URL` (database `eventbyy`), `JWT_SECRET`, `CLIENT_URL`, `PORT`, `PUBLIC_API_URL`, `PAYMENT_WINDOW_MINUTES`, plus the eSewa settings above.
- `frontend/.env.example`: `VITE_API_URL` / `VITE_SOCKET_URL` for production deployments; leave blank locally to use the Vite proxy.

## GitHub and deployment safety

- Never commit `backend/.env`, any other `.env` file, `node_modules`, build output, or files generated under `backend/uploads/`.
- Copy `backend/.env.example` to `backend/.env` and replace every placeholder locally.
- Set a unique JWT secret of at least 32 characters. Do not use the development fallback in production.
- Create the first administrator with `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` when running `npm run prisma:seed`.
- The included eSewa values are for UAT only. Use production credentials only through the deployment platform's secret manager.
- Before publishing, review the GitHub staging list and confirm that no personal uploads or database dumps are included.

## Notes

- A production deployment needs live eSewa merchant credentials, production URLs, HTTPS, production database secrets and end-to-end verification.
- Password reset and email OTP are not configured (no email delivery provider attached).
- Uploaded files are stored locally under `backend/uploads/`; use durable shared storage in production.
