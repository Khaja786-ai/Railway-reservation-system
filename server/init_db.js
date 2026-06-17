// Database Initialization Script for MySQL
// Run this to verify and initialize all tables

const { init, all, get, run, testConnection } = require('./db');

async function verifyTables() {
  console.log('Verifying MySQL database tables...\n');
  
  const tables = await all(`SELECT TABLE_NAME as name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME`);
  console.log('Existing tables:', tables.map(t => t.name).join(', '), '\n');
  
  const requiredTables = ['users', 'trains', 'bookings', 'payments', 'feedback'];
  const existing = tables.map(t => t.name);
  
  for (const table of requiredTables) {
    if (existing.includes(table)) {
      const count = await get(`SELECT COUNT(*) as c FROM ${table}`);
      console.log(`✓ ${table}: ${count.c} records`);
    } else {
      console.log(`✗ ${table}: MISSING`);
    }
  }
  
  console.log('\nChecking admin user...');
  const admin = await get(`SELECT * FROM users WHERE username=?`, ['admin']);
  if (admin) {
    console.log('✓ Admin user exists');
  } else {
    console.log('✗ Admin user missing');
  }
  
  console.log('\nChecking seed trains...');
  const trainCount = await get(`SELECT COUNT(*) as c FROM trains`);
  console.log(`✓ Trains: ${trainCount.c} records`);
  
  console.log('\nDatabase verification complete!');
}

async function main() {
  try {
    await testConnection();
    await init();
    await verifyTables();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

main();

