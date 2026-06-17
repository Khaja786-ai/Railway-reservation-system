const mysql = require('mysql2/promise');

// MySQL connection configuration - connecting to existing database
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: 'Khaja@5404',
  database: 'railwaymanagement', // Your existing database
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✓ MySQL connected successfully');
    connection.release();
    return true;
  } catch (err) {
    console.error('✗ MySQL connection failed:', err.message);
    throw err;
  }
}

function run(sql, params = []) {
  return new Promise(async (resolve, reject) => {
    try {
      const [result] = await pool.execute(sql, params);
      resolve({ id: result.insertId, changes: result.affectedRows });
    } catch (err) {
      reject(err);
    }
  });
}

function all(sql, params = []) {
  return new Promise(async (resolve, reject) => {
    try {
      const [rows] = await pool.execute(sql, params);
      resolve(rows);
    } catch (err) {
      reject(err);
    }
  });
}

function get(sql, params = []) {
  return new Promise(async (resolve, reject) => {
    try {
      const [rows] = await pool.execute(sql, params);
      resolve(rows[0] || null);
    } catch (err) {
      reject(err);
    }
  });
}

async function init() {
  // Test connection to existing database 'railwaymanagement'
  try {
    await get(`SELECT 1`); // Test query to verify connection
    console.log(`✓ Connected to database '${dbConfig.database}'`);
  } catch (err) {
    console.error('✗ Error connecting to database:', err.message);
    console.log('Please ensure MySQL database "railwaymanagement" exists');
    throw err;
  }

  // Create tables (MySQL syntax)
  await run(`CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    joinedOn DATE NOT NULL,
    INDEX idx_username (username),
    INDEX idx_email (email)
  )`);

  await run(`CREATE TABLE IF NOT EXISTS trains (
    id VARCHAR(50) PRIMARY KEY,
    number VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    source VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    arrive TIME NOT NULL,
    depart TIME NOT NULL,
    fare DECIMAL(10,2) NOT NULL,
    seats INT NOT NULL,
    INDEX idx_source (source),
    INDEX idx_destination (destination)
  )`);

  await run(`CREATE TABLE IF NOT EXISTS bookings (
    id VARCHAR(50) PRIMARY KEY,
    pnr VARCHAR(20) UNIQUE NOT NULL,
    userId VARCHAR(50) NOT NULL,
    username VARCHAR(100) NOT NULL,
    trainId VARCHAR(50) NOT NULL,
    trainName VARCHAR(255) NOT NULL,
    trainNumber VARCHAR(20) NOT NULL,
    fromStation VARCHAR(100) NOT NULL,
    toStation VARCHAR(100) NOT NULL,
    date DATE NOT NULL,
    passengerJson TEXT NOT NULL,
    fare DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    INDEX idx_userId (userId),
    INDEX idx_trainId (trainId),
    INDEX idx_pnr (pnr),
    INDEX idx_date (date)
  )`);

  await run(`CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(50) PRIMARY KEY,
    bookingId VARCHAR(50) NOT NULL,
    pnr VARCHAR(20) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    method VARCHAR(20) NOT NULL,
    createdAt DATETIME NOT NULL,
    INDEX idx_bookingId (bookingId)
  )`);

  await run(`CREATE TABLE IF NOT EXISTS feedback (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    createdAt DATETIME NOT NULL
  )`);

  // Ticket Confirmations Table
  await run(`CREATE TABLE IF NOT EXISTS ticket_confirmations (
    id VARCHAR(50) PRIMARY KEY,
    bookingId VARCHAR(50) NOT NULL,
    pnr VARCHAR(20) UNIQUE NOT NULL,
    userId VARCHAR(50) NOT NULL,
    trainId VARCHAR(50) NOT NULL,
    trainName VARCHAR(255) NOT NULL,
    trainNumber VARCHAR(20) NOT NULL,
    fromStation VARCHAR(100) NOT NULL,
    toStation VARCHAR(100) NOT NULL,
    date DATE NOT NULL,
    passengerJson TEXT NOT NULL,
    fare DECIMAL(10,2) NOT NULL,
    seatNumber VARCHAR(20),
    coachNumber VARCHAR(20),
    confirmedAt DATETIME NOT NULL,
    paymentId VARCHAR(50),
    INDEX idx_confirmation_bookingId (bookingId),
    INDEX idx_confirmation_pnr (pnr),
    INDEX idx_confirmation_userId (userId),
    INDEX idx_confirmation_date (date)
  )`);

  // Seat Availability Table
  await run(`CREATE TABLE IF NOT EXISTS seat_availability (
    id VARCHAR(50) PRIMARY KEY,
    trainId VARCHAR(50) NOT NULL,
    trainNumber VARCHAR(20) NOT NULL,
    date DATE NOT NULL,
    totalSeats INT NOT NULL,
    bookedSeats INT NOT NULL DEFAULT 0,
    availableSeats INT NOT NULL,
    classType VARCHAR(50) NOT NULL,
    lastUpdated DATETIME NOT NULL,
    UNIQUE KEY unique_train_date_class (trainId, date, classType),
    INDEX idx_availability_trainId (trainId),
    INDEX idx_availability_date (date),
    INDEX idx_availability_train_date (trainId, date)
  )`);

  // Cancellations Table
  await run(`CREATE TABLE IF NOT EXISTS cancellations (
    id VARCHAR(50) PRIMARY KEY,
    bookingId VARCHAR(50) NOT NULL,
    pnr VARCHAR(20) NOT NULL,
    userId VARCHAR(50) NOT NULL,
    trainId VARCHAR(50) NOT NULL,
    trainName VARCHAR(255) NOT NULL,
    trainNumber VARCHAR(20) NOT NULL,
    fromStation VARCHAR(100) NOT NULL,
    toStation VARCHAR(100) NOT NULL,
    date DATE NOT NULL,
    fare DECIMAL(10,2) NOT NULL,
    refundAmount DECIMAL(10,2),
    cancellationReason TEXT,
    cancelledAt DATETIME NOT NULL,
    cancelledBy VARCHAR(20) NOT NULL,
    status VARCHAR(50) NOT NULL,
    INDEX idx_cancellation_bookingId (bookingId),
    INDEX idx_cancellation_pnr (pnr),
    INDEX idx_cancellation_userId (userId),
    INDEX idx_cancellation_date (date)
  )`);

  // Seed admin
  const admin = await get(`SELECT * FROM users WHERE username=?`, ['admin']);
  if (!admin) {
    const bcrypt = require('bcryptjs');
    const id = 'admin';
    const hash = bcrypt.hashSync('admin', 10);
    await run(`INSERT INTO users(id,name,email,phone,username,password,role,joinedOn) VALUES (?,?,?,?,?,?,?,?)`, [
      id, 'Administrator', 'admin@example.com', '', 'admin', hash, 'Admin', new Date().toISOString().slice(0,10)
    ]);
    console.log('✓ Admin user created');
  }

  // Seed trains if empty
  const countTrains = await get(`SELECT COUNT(*) as c FROM trains`);
  if (!countTrains || countTrains.c === 0) {
    const seed = [
      { id:'101', number:'101', name:'Express A', source:'Delhi', destination:'Mumbai', depart:'07:00', arrive:'15:00', fare:850, seats:40 },
      { id:'102', number:'102', name:'Rajdhani B', source:'Delhi', destination:'Kolkata', depart:'09:30', arrive:'19:00', fare:1200, seats:25 },
      { id:'201', number:'201', name:'Intercity C', source:'Chennai', destination:'Bengaluru', depart:'06:15', arrive:'10:45', fare:550, seats:60 }
    ];
    for (const t of seed) {
      await run(`INSERT INTO trains(id,number,name,source,destination,arrive,depart,fare,seats) VALUES (?,?,?,?,?,?,?,?,?)`, [
        t.id, t.number, t.name, t.source, t.destination, t.arrive, t.depart, t.fare, t.seats
      ]);
    }
    console.log('✓ Sample trains seeded');
  }
  
  console.log('✓ All tables initialized');
}

module.exports = { pool, run, all, get, init, testConnection };
