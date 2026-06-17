# Database Connection Guide

## ✅ Your Database: `railwaymanagement`

The backend is configured to connect to your existing MySQL database `railwaymanagement`.

## Connection Details

- **Host**: localhost
- **User**: root
- **Password**: Khaja@5404
- **Database**: railwaymanagement

## Tables Created Automatically

When you start the server, it will automatically create these 5 tables if they don't exist:

1. **users** - Stores user registrations and login data
   - Fields: id, name, email, phone, username, password, role, joinedOn

2. **trains** - Stores train information
   - Fields: id, number, name, source, destination, arrive, depart, fare, seats

3. **bookings** - Stores ticket bookings
   - Fields: id, pnr, userId, username, trainId, trainName, trainNumber, fromStation, toStation, date, passengerJson, fare, status

4. **payments** - Stores payment transactions
   - Fields: id, bookingId, pnr, amount, method, createdAt

5. **feedback** - Stores contact form submissions
   - Fields: id, name, email, message, createdAt

## How Frontend Data is Saved

All frontend actions automatically save to MySQL:

✅ **User Registration** → `users` table
- When user fills registration form and submits
- Data: name, email, phone, username, password (hashed)

✅ **User Login** → Reads from `users` table
- Validates credentials and creates session

✅ **Train Search** → Reads from `trains` table
- Shows available trains from database

✅ **Book Train** → `bookings` table
- Creates booking with PNR number
- Saves passenger details and travel date

✅ **Payment** → `payments` table + updates `bookings`
- Records payment transaction
- Updates booking status to "Confirmed"

✅ **Contact Form** → `feedback` table
- Saves user feedback/messages

✅ **Admin Actions** → All tables
- View users, bookings, payments
- Manage trains

## Verify Connection

To verify the connection and see all tables:

```bash
cd server
npm run verify
```

This will show:
- Connection status
- All tables in railwaymanagement
- Record count for each table

## Check Data in MySQL

You can check your data directly in MySQL:

```sql
USE railwaymanagement;

-- See all users
SELECT * FROM users;

-- See all bookings
SELECT * FROM bookings;

-- See all payments
SELECT * FROM payments;

-- See all feedback
SELECT * FROM feedback;

-- See all trains
SELECT * FROM trains;
```

## Troubleshooting

### Database doesn't exist?
Create it manually:
```sql
CREATE DATABASE railwaymanagement;
```

### Connection error?
1. Make sure MySQL server is running
2. Check username/password are correct
3. Verify database `railwaymanagement` exists

### Tables not created?
- Check server terminal for error messages
- Make sure you have CREATE TABLE permissions
- Tables are created automatically on first server start

## All Working!

Once server is running:
- Open `index.html` in browser
- Frontend automatically connects to backend
- All form submissions save to MySQL `railwaymanagement` database
- Check your MySQL database to see all data!

