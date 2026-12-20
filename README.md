# RentEasy — Multi-Tenant Vehicle Rental SaaS

RentEasy is a complete multi-tenant vehicle rental platform consisting of a centralized REST API backend, a React web application (serving customers, rental business admins, and platform super-admins), and a Flutter customer mobile app.

---

## Project Structure

| Directory | Stack | Purpose |
| --- | --- | --- |
| `Backend/` | Node.js, Express 5, MongoDB (Mongoose) | Centralized REST API (`/api/v1`), authentication, multi-tenant isolation, file uploads, and database seeders |
| `frontend-web/` | React 19, Vite, React Router | Public marketplace, tenant storefronts (`/t/:tenantSlug`), tenant admin dashboards (`/admin/:tenantSlug`), platform super-admin (`/platform`), and **Android APK download** |
| `frontend-mobile/` | Flutter (Dart) | Customer mobile app for browsing fleets, booking vehicles, viewing QR passes, and tracking payments |

---

## Prerequisites

- **Node.js** (v18 or higher) and **npm**
- **MongoDB** (local MongoDB Community Server on `127.0.0.1:27017` or a MongoDB Atlas connection string)
- **Optional (only if building/running mobile from source):** Flutter SDK (`>=3.0.0`) and Android Studio / Android device.  
  *If you only want to test the mobile app on an Android phone or emulator, you do **not** need Flutter installed — you can download the pre-built APK directly from the web app.*

---

## Quick Start (Run & Test Everything)

### 1. Start the Backend (`Backend/`)

```bash
cd Backend
npm install
```

Create a `.env` file by copying `.env.example`:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Verify the default values in `Backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/renteasy
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
FRONTEND_WEB_URL=http://localhost:5173,http://localhost:3000
MAX_FILE_SIZE_MB=5
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=300
```

Seed the database with sample rental businesses, vehicles, bookings, and demo accounts:

```bash
# Recommended for full testing (10 tenants, vehicles, branches, bookings, payments, reviews)
npm run seed:large

# Or minimal seed (Super Admin + 3 Subscription Plans only)
npm run seed
```

Start the backend server:

```bash
npm run dev
```

Verify the backend is running:
- API liveness: `http://localhost:5000/api/v1/health`
- Database health: `http://localhost:5000/api/v1/health/db`

---

### 2. Start the Web Frontend (`frontend-web/`)

Open a new terminal:

```bash
cd frontend-web
npm install
```

Ensure `.env.development` (or `.env`) is configured (matches `.env.example`):

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_ASSET_BASE_URL=http://localhost:5000
VITE_APP_NAME=RentEasy
```

Start the web development server:

```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

### 3. Download & Test the Mobile App (`RentEasy-Mobile.apk`)

#### Option A: Download Directly from the Website (Recommended for Testers)
1. Start `frontend-web` and open **`http://localhost:5173`**.
2. Click **Mobile App** in the top navigation bar (or scroll down to the **"Rent vehicles on the go"** section).
3. Click **Download Android APK** (served at `/downloads/renteasy-mobile.apk`).
4. Transfer or download `RentEasy-Mobile.apk` onto your Android device (or drag-and-drop it into an Android Emulator) and install it (allow "Install from unknown sources" if prompted).

#### Connecting the Mobile App to Your Local Backend
- **Android Emulator:** No extra setup needed — the app defaults to `http://10.0.2.2:5000/api/v1`, which maps to your host machine's `localhost:5000`.
- **Physical Android Phone (on the same Wi-Fi network):**
  1. Find your computer's local IPv4 address (e.g., `192.168.1.25` via `ipconfig` on Windows or `ifconfig` on macOS/Linux).
  2. Open the RentEasy mobile app and go to **Profile → API Server URL**.
  3. Set the URL to `http://<YOUR_PC_IP>:5000/api/v1` and save.

#### Option B: Run or Rebuild from Flutter Source (`frontend-mobile/`)
If you have the Flutter SDK installed and want to run in debug mode or rebuild the APK:

```bash
cd frontend-mobile
flutter pub get
flutter run
```

To rebuild the release APK and update the downloadable file on the website:

```bash
flutter build apk --release
# Then copy build/app/outputs/flutter-apk/app-release.apk to:
# frontend-web/public/downloads/renteasy-mobile.apk
```

For more mobile-specific details, see [frontend-mobile/README.md](frontend-mobile/README.md) and [frontend-mobile/SETUP_GUIDE.md](frontend-mobile/SETUP_GUIDE.md).

---

## Demo Login Accounts

If you ran `npm run seed:large`, the following accounts are ready to use (all use password **`Demo@12345`**):

| Role | Email | Password | Where to Log In |
| --- | --- | --- | --- |
| **Platform Super Admin** | `admin@renteasy.local` | `Demo@12345` | `http://localhost:5173/platform/login` |
| **Tenant Owner** (`karachi-drives`) | `owner.karachi-drives@renteasy.example.com` | `Demo@12345` | `http://localhost:5173/login` → `/admin/karachi-drives` |
| **Tenant Staff** | `staff.1@renteasy.example.com` | `Demo@12345` | `http://localhost:5173/login` |
| **Customer** | `customer1@customer.renteasy.example.com` | `Demo@12345` | `http://localhost:5173/login` or Mobile App |

*(If you ran `npm run seed` instead of `seed:large`, the default Super Admin is `admin@renteasy.local` / `SuperAdmin@12345`.)*

### Sample Tenant Slugs
Use any of these slugs in the marketplace search bar or URLs (`/t/<slug>` and `/admin/<slug>`):
- `karachi-drives`
- `lahore-wheels`
- `islamabad-auto`
- `rawalpindi-rides`
- `faisalabad-fleet`

---

## End-to-End Testing Walkthrough

1. **Customer Web Flow:**
   - Open `http://localhost:5173` and search for `karachi-drives`.
   - Click **Open** to enter `/t/karachi-drives`.
   - Browse vehicles, filter by category/transmission/price, and open a vehicle detail page.
   - Sign in as `customer1@customer.renteasy.example.com` (`Demo@12345`), create a booking, and submit a payment reference.
2. **Tenant Admin Flow:**
   - Sign in as `owner.karachi-drives@renteasy.example.com` (`Demo@12345`).
   - Open `/admin/karachi-drives` to manage vehicles, branches, bookings, payment verification, staff, reports, and audit logs.
3. **Platform Super Admin Flow:**
   - Open `http://localhost:5173/platform/login` and sign in as `admin@renteasy.local` (`Demo@12345`).
   - Review tenants, approve or suspend businesses, manage subscription plans, and inspect platform invoices.
4. **Mobile App Flow:**
   - Download the APK from `http://localhost:5173` (**Download Android APK**).
   - Install on Android, enter tenant slug `karachi-drives`, sign in as `customer1@customer.renteasy.example.com`, browse the fleet, place a booking, and view your booking QR pass.

---

## Automated Tests

Run automated test suites for each component:

```bash
# Backend (uses mongodb-memory-server + supertest)
cd Backend
npm test

# Web Frontend (Vitest + React Testing Library)
cd frontend-web
npm test

# Mobile App (Flutter unit & widget tests)
cd frontend-mobile
flutter test
```

---

## Troubleshooting

- **MongoDB connection failed:** Make sure your local MongoDB service is running on `127.0.0.1:27017` or update `MONGODB_URI` in `Backend/.env`.
- **Mobile app cannot connect to backend on a physical phone:** `localhost` / `10.0.2.2` only works on emulators. On a real phone, ensure your phone and PC are on the same Wi-Fi, allow port `5000` through your firewall, and set `http://<YOUR_PC_IP>:5000/api/v1` under **Profile → API Server URL** in the app.
- **APK download returns 404 or HTML page:** Verify `frontend-web/public/downloads/renteasy-mobile.apk` exists and restart `npm run dev` (or run `npm run build` for production).
