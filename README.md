# Online Railway System - Setup Guide

## Database Tables

The system uses **5 MySQL tables** based on frontend requirements:

1. **users** - User accounts (registration, login)
   - Fields: id, name, email, phone, username, password (bcrypt), role, joinedOn

2. **trains** - Train information (search, booking, admin management)
   - Fields: id, number, name, source, destination, arrive, depart, fare, seats

3. **bookings** - Ticket bookings (my bookings, admin view, cancellation)
   - Fields: id, pnr, userId, username, trainId, trainName, trainNumber, fromStation, toStation, date, passengerJson, fare, status

4. **payments** - Payment transactions (payment processing, reports)
   - Fields: id, bookingId, pnr, amount, method, createdAt

5. **feedback** - User feedback (contact page)
   - Fields: id, name, email, message, createdAt

See `server/database_schema.sql` for complete schema with indexes.

## Frontend
- Static HTML in project root
- Open `index.html` in a browser (or serve with any static server)
- Frontend automatically detects backend on `localhost:4000` and connects
- Falls back to localStorage if backend is unavailable

## Backend Setup (Node + Express + MySQL)

### Prerequisites
- MySQL server installed and running
- MySQL credentials: username `root`, password `Khaja@5404`

### Step 1: Fix Port Conflict (if needed)
If port 4000 is in use, kill the process:
```powershell
netstat -ano | findstr :4000
taskkill /PID <PID_NUMBER> /F
```

### Step 2: Install Dependencies
```bash
cd server
npm install
```
This installs `mysql2` package (replaces SQLite).

### Step 3: Start Server
```bash
npm start
```
The server will:
- Connect to MySQL automatically
- Create database `railway_db` if it doesn't exist
- Create all 5 tables (users, trains, bookings, payments, feedback)
- Seed admin user and sample trains
- Server runs at `http://localhost:4000`

### Step 4: Verify Database (Optional)
```bash
npm run init-db
```
Shows all tables and record counts.

### Database Configuration
Edit `server/.env` to change MySQL settings:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=Khaja@5404
DB_NAME=railway_db
PORT=4000
```

### Admin Login
- **username**: `admin`
- **password**: `admin`
- **role**: `Admin`

### Verify Connection
- Health check: `GET http://localhost:4000/api/health`
- Database info (Admin only): `GET http://localhost:4000/api/db/info`

### API Summary
- POST `/api/auth/register` { fullname, email, mobile, username, password }
- POST `/api/auth/login` { username, password, role } -> { token, profile }
- GET `/api/search?from=&to=`
- GET `/api/trains`
- POST `/api/trains` (Admin, Bearer)
- PUT `/api/trains/:id` (Admin, Bearer)
- DELETE `/api/trains/:id` (Admin, Bearer)
- GET `/api/bookings/my` (User, Bearer)
- POST `/api/bookings` (User, Bearer)
- POST `/api/bookings/:id/cancel` (User or Admin, Bearer)
- POST `/api/payments` (User or Admin, Bearer)
- POST `/api/feedback`
- GET `/api/admin/summary` (Admin, Bearer)
- GET `/api/admin/users` (Admin, Bearer)
- DELETE `/api/admin/users/:id` (Admin, Bearer)
- GET `/api/admin/bookings` (Admin, Bearer)
- GET `/api/admin/reports` (Admin, Bearer)

## How Frontend Connects to Backend

1. **Auto-detection**: `assets/app.js` checks if backend is available on `localhost:4000`
2. **Connection test**: On page load, makes a health check to `/api/health`
3. **Smart fallback**: If backend is unavailable, uses `localStorage` (demo mode)
4. **All pages connected**: Every page (register, login, search, booking, payment, mybookings, contact, admin pages) automatically uses backend when available

### Pages Using Backend:
- ✅ **index.html** - Search trains, AI assistant
- ✅ **register.html** - POST `/api/auth/register`
- ✅ **login.html** - POST `/api/auth/login`
- ✅ **search.html** - GET `/api/search`
- ✅ **booking.html** - POST `/api/bookings`
- ✅ **payment.html** - POST `/api/payments`
- ✅ **mybookings.html** - GET `/api/bookings/my`, POST `/api/bookings/:id/cancel`
- ✅ **contact.html** - POST `/api/feedback`
- ✅ **admin_dashboard.html** - GET `/api/admin/summary`
- ✅ **manage_trains.html** - GET/POST/PUT/DELETE `/api/trains`
- ✅ **manage_users.html** - GET `/api/admin/users`, DELETE `/api/admin/users/:id`
- ✅ **manage_bookings.html** - GET `/api/admin/bookings`
- ✅ **reports.html** - GET `/api/admin/reports`
- ✅ **ai_assistant.html** - Uses train search API

## Notes
- **MySQL Database**: `railway_db` (auto-created on first run)
- Tables are created automatically when server starts
- All frontend data is saved to MySQL database
- Check MySQL to see all user registrations, bookings, payments, etc.
- Change JWT secret/port via `.env` in `server/` (optional):
```
JWT_SECRET=changeme
PORT=4000
```
- Database schema: See `server/database_schema.sql`
- Verify tables: Run `npm run init-db` in `server/` directory

