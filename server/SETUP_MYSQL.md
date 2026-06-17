# MySQL Setup Instructions

## Step 1: Kill Process Using Port 4000

Open PowerShell and run:
```powershell
netstat -ano | findstr :4000
```

Then kill the process (replace 17820 with the PID you see):
```powershell
taskkill /PID 17820 /F
```

## Step 2: Install MySQL Dependencies

```bash
cd server
npm install
```

This will install `mysql2` package.

## Step 3: Ensure MySQL is Running

Make sure MySQL server is running on your machine with:
- Username: `root`
- Password: `Khaja@5404`

## Step 4: Start the Server

```bash
npm start
```

The server will:
1. Connect to MySQL
2. Create database `railway_db` if it doesn't exist
3. Create all 5 tables automatically
4. Seed admin user and sample trains

## Step 5: Verify Database

```bash
npm run init-db
```

This will show all tables and their record counts.

## Troubleshooting

### MySQL Connection Error?
- Make sure MySQL server is running
- Check username/password in `server/.env`
- Verify MySQL is accessible on `localhost`

### Port Still in Use?
- Change PORT in `server/.env` to a different number (e.g., 4001)
- Or kill the process using the port

### Tables Not Created?
- Delete database `railway_db` and restart server
- Or manually create: `CREATE DATABASE railway_db;`

## All Frontend Data Goes to MySQL

✅ User registration → `users` table
✅ Train bookings → `bookings` table  
✅ Payments → `payments` table
✅ Feedback → `feedback` table
✅ Admin actions → All tables

Check your MySQL database to see all data!

