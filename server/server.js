const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { init, all, get, run } = require('./db');

const app = express();
const PORT = 4000;
const JWT_SECRET = 'devsecret';

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

function uid(prefix='id') { return `${prefix}_${Math.random().toString(36).slice(2,10)}`; }
function todayISO() { return new Date().toISOString().slice(0,10); }
function mysqlDateTime() {
  // Format for MySQL DATETIME: YYYY-MM-DD HH:MM:SS
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function auth(optional=false) {
  return (req,res,next)=>{
    const header = req.headers.authorization;
    if (!header) { if (optional) return next(); return res.status(401).json({error:'Unauthorized'}); }
    const token = header.replace('Bearer ','');
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch(e) { return res.status(401).json({error:'Invalid token'}); }
  };
}

// Health check
app.get('/api/health', async (_req,res) => {
  try {
    // Quick DB test
    await get(`SELECT 1`);
    res.json({ ok: true, db: 'connected', timestamp: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ ok: false, error: 'Database error' });
  }
});

// Database info endpoint (for debugging)
app.get('/api/db/info', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  try {
    const tables = await all(`SELECT TABLE_NAME as name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME`);
    const info = {};
    for (const t of tables) {
      const count = await get(`SELECT COUNT(*) as c FROM ${t.name}`);
      info[t.name] = count.c;
    }
    res.json({ tables, info });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Auth
app.post('/api/auth/register', async (req,res) => {
  try {
    const { fullname, email, mobile, username, password } = req.body;
    console.log('Registration request:', { fullname, email, username });
    if (!fullname || !username || !password) {
      console.log('Missing fields');
      return res.status(400).json({error:'Missing fields'});
    }
    const exists = await get(`SELECT 1 FROM users WHERE username=? OR email=?`, [username, email]);
    if (exists) {
      console.log('User already exists');
      return res.status(409).json({error:'User exists'});
    }
    const id = uid('u');
    const hash = bcrypt.hashSync(password, 10);
    await run(`INSERT INTO users(id,name,email,phone,username,password,role,joinedOn) VALUES (?,?,?,?,?,?,?,?)`, [
      id, fullname, email||'', mobile||'', username, hash, 'User', todayISO()
    ]);
    console.log('User registered successfully:', id);
    res.json({ ok:true, id });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({error: 'Server error: ' + error.message});
  }
});

app.post('/api/auth/login', async (req,res) => {
  const { username, password, role } = req.body;
  const user = await get(`SELECT * FROM users WHERE username=? OR email=?`, [username, username]);
  if (!user) return res.status(401).json({error:'Invalid'});
  if (role && user.role !== role) return res.status(401).json({error:'Role mismatch'});
  const ok = bcrypt.compareSync(password, user.password);
  if (!ok) return res.status(401).json({error:'Invalid'});
  const token = jwt.sign({ userId:user.id, username:user.username, role:user.role, name:user.name }, JWT_SECRET, { expiresIn:'2d' });
  res.json({ token, profile: { id:user.id, name:user.name, role:user.role, username:user.username } });
});

// Trains
app.get('/api/trains', async (_req,res) => {
  try {
    const rows = await all(`SELECT * FROM trains ORDER BY number`);
    console.log(`GET /api/trains: Returning ${rows.length} trains`);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching trains:', error);
    res.status(500).json({error: 'Failed to fetch trains: ' + error.message});
  }
});

app.post('/api/trains', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  const { number, name, source, destination, arrive, depart, fare, seats } = req.body;
  const id = uid('t');
  await run(`INSERT INTO trains(id,number,name,source,destination,arrive,depart,fare,seats) VALUES (?,?,?,?,?,?,?,?,?)`, [
    id, number, name, source, destination, arrive, depart, fare, seats
  ]);
  res.json({ ok:true, id });
});

app.put('/api/trains/:id', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  const { id } = req.params;
  const { number, name, source, destination, arrive, depart, fare, seats } = req.body;
  await run(`UPDATE trains SET number=?, name=?, source=?, destination=?, arrive=?, depart=?, fare=?, seats=? WHERE id=?`, [
    number, name, source, destination, arrive, depart, fare, seats, id
  ]);
  res.json({ ok:true });
});

app.delete('/api/trains/:id', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  const { id } = req.params;
  await run(`DELETE FROM trains WHERE id=?`, [id]);
  res.json({ ok:true });
});

// Search
app.get('/api/search', async (req,res) => {
  try {
    const { from, to } = req.query;
    let sql = `SELECT * FROM trains WHERE 1=1`;
    const params = [];
    if (from && from.trim()) {
      sql += ` AND LOWER(source) LIKE LOWER(?)`;
      params.push(`%${from.trim()}%`);
    }
    if (to && to.trim()) {
      sql += ` AND LOWER(destination) LIKE LOWER(?)`;
      params.push(`%${to.trim()}%`);
    }
    sql += ` ORDER BY number`;
    const rows = await all(sql, params);
    console.log(`Search: Found ${rows.length} trains (from: ${from || 'all'}, to: ${to || 'all'})`);
    res.json(rows);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({error: 'Search failed: ' + error.message});
  }
});

// Bookings (User)
app.get('/api/bookings/my', auth(), async (req,res) => {
  const rows = await all(`SELECT * FROM bookings WHERE userId=? ORDER BY date DESC`, [req.user.userId]);
  res.json(rows);
});

app.post('/api/bookings', auth(), async (req,res) => {
  try {
    if (req.user.role !== 'User') return res.status(403).json({error:'Forbidden'});
    const { trainId, trainName, trainNumber, from, to, date, passenger, fare } = req.body;
    console.log('Booking request:', { trainId, userId: req.user.userId, username: req.user.username });
    const id = uid('bk');
    const pnr = String(Math.floor(90000 + Math.random()*99999));
    await run(`INSERT INTO bookings(id,pnr,userId,username,trainId,trainName,trainNumber,fromStation,toStation,date,passengerJson,fare,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`, [
      id, pnr, req.user.userId, req.user.username, trainId, trainName, trainNumber, from, to, date, JSON.stringify(passenger), fare, 'Pending Payment'
    ]);
    console.log('Booking created:', id, pnr);
    res.json({ ok:true, id, pnr });
  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({error: 'Server error: ' + error.message});
  }
});

app.post('/api/bookings/:id/cancel', auth(), async (req,res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const row = await get(`SELECT * FROM bookings WHERE id=?`, [id]);
    if (!row) return res.status(404).json({error:'Not found'});
    if (req.user.role !== 'Admin' && row.userId !== req.user.userId) return res.status(403).json({error:'Forbidden'});
    
    // Update booking status
    await run(`UPDATE bookings SET status='Cancelled' WHERE id=?`, [id]);
    
    // Create cancellation record
    const cancellationId = uid('can');
    const cancelledAt = mysqlDateTime();
    const refundAmount = row.fare * 0.8; // 80% refund (example)
    const cancelledBy = req.user.role === 'Admin' ? 'Admin' : 'User';
    
    await run(`INSERT INTO cancellations(id,bookingId,pnr,userId,trainId,trainName,trainNumber,fromStation,toStation,date,fare,refundAmount,cancellationReason,cancelledAt,cancelledBy,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [
      cancellationId, id, row.pnr, row.userId, row.trainId, row.trainName, row.trainNumber, row.fromStation, row.toStation, row.date, row.fare, refundAmount, reason || 'User cancellation', cancelledAt, cancelledBy, 'Processing'
    ]);
    
    // Update seat availability (free up seats)
    // Handle passengerJson - it might be a string or already an object
    let passenger = {};
    try {
      if (typeof row.passengerJson === 'string') {
        passenger = JSON.parse(row.passengerJson || '{}');
      } else if (row.passengerJson && typeof row.passengerJson === 'object') {
        passenger = row.passengerJson;
      }
    } catch (e) {
      console.error('Error parsing passengerJson in cancellation:', e);
      passenger = {};
    }
    const classType = passenger.class || 'General';
    const seatAvail = await get(`SELECT * FROM seat_availability WHERE trainId=? AND date=? AND classType=?`, [row.trainId, row.date, classType]);
    if (seatAvail) {
      const freedSeats = passenger.count || 1;
      const newBooked = Math.max(0, seatAvail.bookedSeats - freedSeats);
      const newAvailable = seatAvail.totalSeats - newBooked;
      await run(`UPDATE seat_availability SET bookedSeats=?, availableSeats=?, lastUpdated=? WHERE id=?`, [
        newBooked, newAvailable, cancelledAt, seatAvail.id
      ]);
    }
    
    res.json({ ok:true, cancellationId, refundAmount });
  } catch (error) {
    console.error('Cancellation error:', error);
    res.status(500).json({error: 'Server error: ' + error.message});
  }
});

// Payments
app.post('/api/payments', auth(), async (req,res) => {
  try {
    const { bookingId, amount, method } = req.body;
    console.log('Payment request:', { bookingId, amount, method, userId: req.user.userId });
    
    if (!bookingId) {
      return res.status(400).json({error:'Booking ID is required'});
    }
    
    const b = await get(`SELECT * FROM bookings WHERE id=?`, [bookingId]);
    console.log('Booking found:', b ? 'Yes' : 'No');
    
    if (!b) {
      console.error('Booking not found with ID:', bookingId);
      return res.status(404).json({error:'Booking not found. Please try booking again.'});
    }
    
    if (req.user.role !== 'Admin' && b.userId !== req.user.userId) {
      console.error('User mismatch:', { bookingUserId: b.userId, currentUserId: req.user.userId });
      return res.status(403).json({error:'You can only pay for your own bookings'});
    }
    
    // Handle passengerJson - it might be a string or already an object (mysql2 can auto-parse JSON)
    let passenger = {};
    let passengerJsonString = '{}';
    
    try {
      console.log('passengerJson type:', typeof b.passengerJson, 'value:', b.passengerJson);
      
      if (!b.passengerJson) {
        passenger = {};
        passengerJsonString = '{}';
      } else if (typeof b.passengerJson === 'string') {
        // It's a string, parse it
        passenger = JSON.parse(b.passengerJson);
        passengerJsonString = b.passengerJson; // Use the original string
      } else if (typeof b.passengerJson === 'object') {
        // It's already an object (mysql2 auto-parsed it)
        passenger = b.passengerJson;
        passengerJsonString = JSON.stringify(b.passengerJson); // Convert to string for storage
      } else {
        console.warn('Unexpected passengerJson type:', typeof b.passengerJson);
        passenger = {};
        passengerJsonString = '{}';
      }
      
      console.log('Parsed passenger:', passenger);
      console.log('passengerJsonString:', passengerJsonString);
    } catch (e) {
      console.error('Error parsing passengerJson:', e);
      console.error('Error details:', e.message, e.stack);
      passenger = {};
      passengerJsonString = '{}';
    }
    
    const id = uid('pay');
    const createdAt = mysqlDateTime();
    console.log('Payment datetime:', createdAt);
    
    await run(`INSERT INTO payments(id,bookingId,pnr,amount,method,createdAt) VALUES (?,?,?,?,?,?)`, [
      id, bookingId, b.pnr, amount, method, createdAt
    ]);
    await run(`UPDATE bookings SET status='Confirmed' WHERE id=?`, [bookingId]);
    
    // Create ticket confirmation record
    const confirmationId = uid('tc');
    
    try {
      await run(`INSERT INTO ticket_confirmations(id,bookingId,pnr,userId,trainId,trainName,trainNumber,fromStation,toStation,date,passengerJson,fare,seatNumber,coachNumber,confirmedAt,paymentId) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [
        confirmationId, bookingId, b.pnr, b.userId, b.trainId, b.trainName, b.trainNumber, b.fromStation, b.toStation, b.date, passengerJsonString, b.fare, null, null, createdAt, id
      ]);
      console.log('Ticket confirmation created:', confirmationId);
    } catch (e) {
      console.error('Error creating ticket confirmation:', e);
      console.error('Error details:', e.message);
      throw e; // Re-throw to be caught by outer catch
    }
    
    // Update seat availability
    const classType = passenger.class || 'General';
    const seatAvail = await get(`SELECT * FROM seat_availability WHERE trainId=? AND date=? AND classType=?`, [b.trainId, b.date, classType]);
    if (seatAvail) {
      const newBooked = seatAvail.bookedSeats + (passenger.count || 1);
      const newAvailable = Math.max(0, seatAvail.totalSeats - newBooked);
      await run(`UPDATE seat_availability SET bookedSeats=?, availableSeats=?, lastUpdated=? WHERE id=?`, [
        newBooked, newAvailable, createdAt, seatAvail.id
      ]);
    } else {
      // Create new seat availability record
      const train = await get(`SELECT * FROM trains WHERE id=?`, [b.trainId]);
      const totalSeats = train.seats || 100;
      const bookedSeats = passenger.count || 1;
      const availableSeats = Math.max(0, totalSeats - bookedSeats);
      const seatAvailId = uid('sa');
      await run(`INSERT INTO seat_availability(id,trainId,trainNumber,date,totalSeats,bookedSeats,availableSeats,classType,lastUpdated) VALUES (?,?,?,?,?,?,?,?,?)`, [
        seatAvailId, b.trainId, b.trainNumber, b.date, totalSeats, bookedSeats, availableSeats, classType, createdAt
      ]);
    }
    
    console.log('Payment processed successfully:', id);
    res.json({ ok:true, id, pnr: b.pnr, confirmationId });
  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({error: 'Server error: ' + error.message});
  }
});

// Feedback
app.post('/api/feedback', async (req,res) => {
  try {
    const { name, email, message } = req.body;
    console.log('Feedback received:', { name, email });
    if (!name || !email || !message) {
      return res.status(400).json({error:'Missing fields'});
    }
    const id = uid('fb');
    await run(`INSERT INTO feedback(id,name,email,message,createdAt) VALUES (?,?,?,?,?)`, [
      id, name, email, message, mysqlDateTime()
    ]);
    console.log('Feedback saved:', id);
    res.json({ ok:true, id });
  } catch (error) {
    console.error('Feedback error:', error);
    res.status(500).json({error: 'Server error: ' + error.message});
  }
});

// Admin
app.get('/api/admin/summary', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  const trains = await get(`SELECT COUNT(*) as c FROM trains`);
  const users = await get(`SELECT COUNT(*) as c FROM users WHERE role='User'`);
  const bookings = await get(`SELECT COUNT(*) as c FROM bookings`);
  const cancels = await get(`SELECT COUNT(*) as c FROM bookings WHERE status='Cancelled'`);
  res.json({ totalTrains:trains.c, totalUsers:users.c, totalBookings:bookings.c, cancellations:cancels.c });
});

app.get('/api/admin/users', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  const rows = await all(`SELECT id,name,email,phone,username,role,joinedOn FROM users WHERE role!='Admin' ORDER BY joinedOn DESC`);
  res.json(rows);
});

app.delete('/api/admin/users/:id', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  await run(`DELETE FROM users WHERE id=?`, [req.params.id]);
  res.json({ ok:true });
});

app.get('/api/admin/bookings', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  const rows = await all(`SELECT * FROM bookings ORDER BY date DESC`);
  res.json(rows);
});

app.get('/api/admin/reports', auth(), async (req,res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({error:'Forbidden'});
  const perDay = await all(`SELECT date as day, COUNT(*) as count FROM bookings GROUP BY date ORDER BY day DESC`);
  const revenue = await get(`SELECT IFNULL(SUM(amount),0) as total FROM payments`);
  res.json({ perDay, revenue: revenue?.total || 0 });
});

// Ticket Confirmations
app.get('/api/ticket-confirmations', auth(), async (req,res) => {
  try {
    if (req.user.role === 'Admin') {
      const rows = await all(`SELECT * FROM ticket_confirmations ORDER BY confirmedAt DESC`);
      res.json(rows);
    } else {
      const rows = await all(`SELECT * FROM ticket_confirmations WHERE userId=? ORDER BY confirmedAt DESC`, [req.user.userId]);
      res.json(rows);
    }
  } catch (error) {
    console.error('Error fetching confirmations:', error);
    res.status(500).json({error: 'Server error: ' + error.message});
  }
});

app.get('/api/ticket-confirmations/:pnr', auth(), async (req,res) => {
  try {
    const { pnr } = req.params;
    const row = await get(`SELECT * FROM ticket_confirmations WHERE pnr=?`, [pnr]);
    if (!row) return res.status(404).json({error:'Not found'});
    if (req.user.role !== 'Admin' && row.userId !== req.user.userId) return res.status(403).json({error:'Forbidden'});
    res.json(row);
  } catch (error) {
    console.error('Error fetching confirmation:', error);
    res.status(500).json({error: 'Server error: ' + error.message});
  }
});

// Seat Availability
// IMPORTANT: More specific route (/check) must come BEFORE general route
app.get('/api/seat-availability/check', async (req,res) => {
  try {
    const { trainId, date, classType } = req.query;
    if (!trainId || !date || !classType) {
      return res.status(400).json({error:'Missing required parameters: trainId, date, classType'});
    }
    const row = await get(`SELECT * FROM seat_availability WHERE trainId=? AND date=? AND classType=?`, [trainId, date, classType]);
    if (row) {
      res.json(row);
    } else {
      // If no record exists, check train and return default
      const train = await get(`SELECT * FROM trains WHERE id=?`, [trainId]);
      if (!train) return res.status(404).json({error:'Train not found'});
      res.json({
        trainId,
        trainNumber: train.number,
        date,
        totalSeats: train.seats || 100,
        bookedSeats: 0,
        availableSeats: train.seats || 100,
        classType,
        lastUpdated: mysqlDateTime()
      });
    }
  } catch (error) {
    console.error('Error checking seat availability:', error);
    // If table doesn't exist yet, return default based on train
    if (error.message.includes("doesn't exist") || error.message.includes("Unknown table")) {
      try {
        const train = await get(`SELECT * FROM trains WHERE id=?`, [req.query.trainId]);
        if (!train) return res.status(404).json({error:'Train not found'});
        res.json({
          trainId: req.query.trainId,
          trainNumber: train.number,
          date: req.query.date,
          totalSeats: train.seats || 100,
          bookedSeats: 0,
          availableSeats: train.seats || 100,
          classType: req.query.classType,
          lastUpdated: mysqlDateTime()
        });
      } catch (e) {
        res.status(500).json({error: 'Server error: ' + error.message});
      }
    } else {
      res.status(500).json({error: 'Server error: ' + error.message});
    }
  }
});

app.get('/api/seat-availability', async (req,res) => {
  try {
    const { trainId, date, classType } = req.query;
    let sql = `SELECT * FROM seat_availability WHERE 1=1`;
    const params = [];
    if (trainId) {
      sql += ` AND trainId=?`;
      params.push(trainId);
    }
    if (date) {
      sql += ` AND date=?`;
      params.push(date);
    }
    if (classType) {
      sql += ` AND classType=?`;
      params.push(classType);
    }
    sql += ` ORDER BY date, trainNumber`;
    const rows = await all(sql, params);
    res.json(rows || []);
  } catch (error) {
    console.error('Error fetching seat availability:', error);
    // If table doesn't exist yet, return empty array instead of error
    if (error.message.includes("doesn't exist") || error.message.includes("Unknown table")) {
      console.log('Seat availability table not found, returning empty array');
      res.json([]);
    } else {
      res.status(500).json({error: 'Server error: ' + error.message});
    }
  }
});

// Cancellations
app.get('/api/cancellations', auth(), async (req,res) => {
  try {
    if (req.user.role === 'Admin') {
      const rows = await all(`SELECT * FROM cancellations ORDER BY cancelledAt DESC`);
      res.json(rows || []);
    } else {
      const rows = await all(`SELECT * FROM cancellations WHERE userId=? ORDER BY cancelledAt DESC`, [req.user.userId]);
      res.json(rows || []);
    }
  } catch (error) {
    console.error('Error fetching cancellations:', error);
    // If table doesn't exist yet, return empty array instead of error
    if (error.message.includes("doesn't exist") || error.message.includes("Unknown table")) {
      console.log('Cancellations table not found, returning empty array');
      res.json([]);
    } else {
      res.status(500).json({error: 'Server error: ' + error.message});
    }
  }
});

app.get('/api/cancellations/:id', auth(), async (req,res) => {
  try {
    const { id } = req.params;
    const row = await get(`SELECT * FROM cancellations WHERE id=?`, [id]);
    if (!row) return res.status(404).json({error:'Not found'});
    if (req.user.role !== 'Admin' && row.userId !== req.user.userId) return res.status(403).json({error:'Forbidden'});
    res.json(row);
  } catch (error) {
    console.error('Error fetching cancellation:', error);
    res.status(500).json({error: 'Server error: ' + error.message});
  }
});

init().then(async () => {
  // Test MySQL connection
  const { testConnection } = require('./db');
  await testConnection();
  
  // Start server with error handling for port conflicts
  app.listen(PORT, () => {
    console.log(`\n✓ Server running on http://localhost:${PORT}`);
    console.log(`✓ Database: MySQL (railway_db)`);
    console.log(`✓ Frontend: Open index.html in browser\n`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n✗ Port ${PORT} is already in use!`);
      console.log(`\nTo fix this, either:`);
      console.log(`1. Kill the process using port ${PORT}:`);
      console.log(`   netstat -ano | findstr :${PORT}`);
      console.log(`   taskkill /PID <PID_NUMBER> /F`);
      console.log(`\n2. Or use a different port by setting PORT in .env file\n`);
      process.exit(1);
    } else {
      throw err;
    }
  });
});


