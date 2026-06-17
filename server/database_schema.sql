-- Online Railway Database Schema
-- SQLite Database Tables

-- Users Table: Stores user accounts (both regular users and admins)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    phone TEXT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,  -- bcrypt hashed
    role TEXT NOT NULL,       -- 'User' or 'Admin'
    joinedOn TEXT NOT NULL    -- ISO date string (YYYY-MM-DD)
);

-- Trains Table: Stores train information
CREATE TABLE IF NOT EXISTS trains (
    id TEXT PRIMARY KEY,
    number TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    source TEXT NOT NULL,
    destination TEXT NOT NULL,
    arrive TEXT NOT NULL,     -- Time format: HH:MM
    depart TEXT NOT NULL,     -- Time format: HH:MM
    fare REAL NOT NULL,       -- Decimal fare amount
    seats INTEGER NOT NULL    -- Available seats
);

-- Bookings Table: Stores ticket bookings
CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    pnr TEXT UNIQUE NOT NULL,        -- PNR number (e.g., 90001)
    userId TEXT NOT NULL,             -- References users.id
    username TEXT NOT NULL,
    trainId TEXT NOT NULL,            -- References trains.id
    trainName TEXT NOT NULL,
    trainNumber TEXT NOT NULL,
    fromStation TEXT NOT NULL,
    toStation TEXT NOT NULL,
    date TEXT NOT NULL,               -- Travel date (YYYY-MM-DD)
    passengerJson TEXT NOT NULL,      -- JSON: {name, age, gender, class, count}
    fare REAL NOT NULL,
    status TEXT NOT NULL              -- 'Pending Payment', 'Confirmed', 'Cancelled'
);

-- Payments Table: Stores payment transactions
CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    bookingId TEXT NOT NULL,          -- References bookings.id
    pnr TEXT NOT NULL,                -- References bookings.pnr
    amount REAL NOT NULL,
    method TEXT NOT NULL,              -- 'Card' or 'UPI'
    createdAt TEXT NOT NULL            -- ISO timestamp
);

-- Feedback Table: Stores user feedback/contact messages
CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    createdAt TEXT NOT NULL           -- ISO timestamp
);

-- Ticket Confirmations Table: Stores confirmed ticket details
CREATE TABLE IF NOT EXISTS ticket_confirmations (
    id TEXT PRIMARY KEY,
    bookingId TEXT NOT NULL,          -- References bookings.id
    pnr TEXT UNIQUE NOT NULL,          -- References bookings.pnr
    userId TEXT NOT NULL,              -- References users.id
    trainId TEXT NOT NULL,             -- References trains.id
    trainName TEXT NOT NULL,
    trainNumber TEXT NOT NULL,
    fromStation TEXT NOT NULL,
    toStation TEXT NOT NULL,
    date TEXT NOT NULL,                -- Travel date (YYYY-MM-DD)
    passengerJson TEXT NOT NULL,       -- JSON: passenger details
    fare REAL NOT NULL,
    seatNumber TEXT,                  -- Seat number if assigned
    coachNumber TEXT,                 -- Coach number if assigned
    confirmedAt TEXT NOT NULL,         -- Confirmation timestamp
    paymentId TEXT,                    -- References payments.id
    INDEX idx_confirmation_bookingId (bookingId),
    INDEX idx_confirmation_pnr (pnr),
    INDEX idx_confirmation_userId (userId),
    INDEX idx_confirmation_date (date)
);

-- Seat Availability Table: Tracks seat availability per train per date
CREATE TABLE IF NOT EXISTS seat_availability (
    id TEXT PRIMARY KEY,
    trainId TEXT NOT NULL,             -- References trains.id
    trainNumber TEXT NOT NULL,
    date TEXT NOT NULL,                -- Travel date (YYYY-MM-DD)
    totalSeats INTEGER NOT NULL,       -- Total seats in train
    bookedSeats INTEGER NOT NULL DEFAULT 0,  -- Number of booked seats
    availableSeats INTEGER NOT NULL,   -- Available seats (totalSeats - bookedSeats)
    classType TEXT NOT NULL,           -- 'Sleeper', 'AC', 'General'
    lastUpdated TEXT NOT NULL,         -- Last update timestamp
    UNIQUE(trainId, date, classType),
    INDEX idx_availability_trainId (trainId),
    INDEX idx_availability_date (date),
    INDEX idx_availability_train_date (trainId, date)
);

-- Cancellations Table: Stores cancellation records
CREATE TABLE IF NOT EXISTS cancellations (
    id TEXT PRIMARY KEY,
    bookingId TEXT NOT NULL,           -- References bookings.id
    pnr TEXT NOT NULL,                 -- References bookings.pnr
    userId TEXT NOT NULL,              -- References users.id
    trainId TEXT NOT NULL,             -- References trains.id
    trainName TEXT NOT NULL,
    trainNumber TEXT NOT NULL,
    fromStation TEXT NOT NULL,
    toStation TEXT NOT NULL,
    date TEXT NOT NULL,                -- Original travel date
    fare REAL NOT NULL,                -- Original fare amount
    refundAmount REAL,                 -- Refund amount (if applicable)
    cancellationReason TEXT,          -- Reason for cancellation
    cancelledAt TEXT NOT NULL,         -- Cancellation timestamp
    cancelledBy TEXT NOT NULL,         -- 'User' or 'Admin'
    status TEXT NOT NULL,              -- 'Refunded', 'Processing', 'Completed'
    INDEX idx_cancellation_bookingId (bookingId),
    INDEX idx_cancellation_pnr (pnr),
    INDEX idx_cancellation_userId (userId),
    INDEX idx_cancellation_date (date)
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_bookings_userId ON bookings(userId);
CREATE INDEX IF NOT EXISTS idx_bookings_trainId ON bookings(trainId);
CREATE INDEX IF NOT EXISTS idx_bookings_pnr ON bookings(pnr);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
CREATE INDEX IF NOT EXISTS idx_payments_bookingId ON payments(bookingId);
CREATE INDEX IF NOT EXISTS idx_trains_source ON trains(source);
CREATE INDEX IF NOT EXISTS idx_trains_destination ON trains(destination);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

