-- Online Railway Database Schema for MySQL
-- All tables are auto-created when server starts

-- Create database (if not exists)
CREATE DATABASE IF NOT EXISTS railway_db;
USE railway_db;

-- Users Table: Stores user accounts (both regular users and admins)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,  -- bcrypt hashed
    role VARCHAR(20) NOT NULL,       -- 'User' or 'Admin'
    joinedOn DATE NOT NULL,          -- ISO date string (YYYY-MM-DD)
    INDEX idx_username (username),
    INDEX idx_email (email)
);

-- Trains Table: Stores train information
CREATE TABLE IF NOT EXISTS trains (
    id VARCHAR(50) PRIMARY KEY,
    number VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    source VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    arrive TIME NOT NULL,            -- Time format: HH:MM:SS
    depart TIME NOT NULL,             -- Time format: HH:MM:SS
    fare DECIMAL(10,2) NOT NULL,      -- Decimal fare amount
    seats INT NOT NULL,               -- Available seats
    INDEX idx_source (source),
    INDEX idx_destination (destination)
);

-- Bookings Table: Stores ticket bookings
CREATE TABLE IF NOT EXISTS bookings (
    id VARCHAR(50) PRIMARY KEY,
    pnr VARCHAR(20) UNIQUE NOT NULL,        -- PNR number (e.g., 90001)
    userId VARCHAR(50) NOT NULL,             -- References users.id
    username VARCHAR(100) NOT NULL,
    trainId VARCHAR(50) NOT NULL,            -- References trains.id
    trainName VARCHAR(255) NOT NULL,
    trainNumber VARCHAR(20) NOT NULL,
    fromStation VARCHAR(100) NOT NULL,
    toStation VARCHAR(100) NOT NULL,
    date DATE NOT NULL,                      -- Travel date (YYYY-MM-DD)
    passengerJson TEXT NOT NULL,             -- JSON: {name, age, gender, class, count}
    fare DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) NOT NULL,             -- 'Pending Payment', 'Confirmed', 'Cancelled'
    INDEX idx_userId (userId),
    INDEX idx_trainId (trainId),
    INDEX idx_pnr (pnr),
    INDEX idx_date (date)
);

-- Payments Table: Stores payment transactions
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(50) PRIMARY KEY,
    bookingId VARCHAR(50) NOT NULL,          -- References bookings.id
    pnr VARCHAR(20) NOT NULL,                 -- References bookings.pnr
    amount DECIMAL(10,2) NOT NULL,
    method VARCHAR(20) NOT NULL,              -- 'Card' or 'UPI'
    createdAt DATETIME NOT NULL,              -- ISO timestamp
    INDEX idx_bookingId (bookingId)
);

-- Feedback Table: Stores user feedback/contact messages
CREATE TABLE IF NOT EXISTS feedback (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    createdAt DATETIME NOT NULL              -- ISO timestamp
);

-- Note: All tables are automatically created when server starts
-- No need to run this SQL manually unless you want to reset the database

