# Backend Connection Guide

## Quick Start

1. **Start Backend**:
   ```bash
   cd server
   npm install
   npm start
   ```
   Server will run on `http://localhost:4000`

2. **Open Frontend**:
   - Open `index.html` in your browser
   - The frontend will automatically detect and connect to the backend

## How It Works

### Automatic Detection
- Frontend checks for backend on `localhost:4000` when page loads
- Makes a health check request to `/api/health`
- If successful → uses backend API
- If failed → falls back to localStorage (demo mode)

### Database Tables Created
All tables are **automatically created** when server starts:

1. **users** - User registration and login
2. **trains** - Train data for search and booking
3. **bookings** - Ticket bookings with PNR
4. **payments** - Payment transactions
5. **feedback** - Contact form submissions

### Verify Connection

**Option 1: Browser Console**
- Open browser DevTools (F12)
- Check console for: `✓ Backend connected` or `Backend not available...`

**Option 2: Health Endpoint**
- Visit: `http://localhost:4000/api/health`
- Should return: `{"ok":true,"db":"connected","timestamp":"..."}`

**Option 3: Database Info (Admin only)**
- Login as admin
- Visit: `http://localhost:4000/api/db/info`
- Shows all tables and record counts

## Troubleshooting

### Backend Not Connecting?

1. **Check if server is running**:
   ```bash
   # In server directory
   npm start
   ```
   Should see: `Server running on http://localhost:4000`

2. **Check port 4000 is free**:
   - Windows: `netstat -ano | findstr :4000`
   - If port is busy, change PORT in `.env` file

3. **Check database file**:
   - Should see `server/railway.db` after first run
   - Delete it to recreate tables

4. **Verify tables**:
   ```bash
   npm run init-db
   ```
   Should show all 5 tables with counts

### Frontend Shows localStorage Mode?

- Backend is not running or not accessible
- Check browser console for errors
- Verify `http://localhost:4000/api/health` works
- Frontend will work in demo mode (localStorage) but data won't persist

### Database Errors?

- Delete `server/railway.db` and restart server
- Tables will be recreated automatically
- Run `npm run init-db` to verify

## All Pages Connected

Every page automatically uses backend when available:

- ✅ **Home** - Train search API
- ✅ **Register** - User registration API  
- ✅ **Login** - Authentication API
- ✅ **Search** - Train search API
- ✅ **Booking** - Create booking API
- ✅ **Payment** - Payment processing API
- ✅ **My Bookings** - User bookings API
- ✅ **Contact** - Feedback API
- ✅ **Admin Dashboard** - Summary API
- ✅ **Manage Trains** - CRUD operations API
- ✅ **Manage Users** - User management API
- ✅ **Manage Bookings** - All bookings API
- ✅ **Reports** - Statistics API
- ✅ **AI Assistant** - Train search API

## Testing

### Test Registration
1. Go to `register.html`
2. Fill form and submit
3. Check browser console for API call
4. Check database: `SELECT * FROM users WHERE username='testuser'`

### Test Login
1. Go to `login.html`
2. Login with admin/admin (role: Admin)
3. Should redirect to admin dashboard
4. Check browser console for JWT token

### Test Booking Flow
1. Search trains
2. Click "Book Now"
3. Fill booking form
4. Complete payment
5. Check `mybookings.html`
6. Verify in database: `SELECT * FROM bookings`

## Production Deployment

When deploying:
1. Change `BASE_URL` in `assets/app.js` to your server URL
2. Set `JWT_SECRET` in `.env` to a strong secret
3. Use a production database (PostgreSQL, MySQL) instead of SQLite
4. Enable HTTPS
5. Set proper CORS origins

