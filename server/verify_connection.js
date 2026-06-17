// Quick script to verify database connection and show tables
const { pool, all, get } = require('./db');

async function verify() {
  try {
    console.log('Testing connection to railwaymanagement database...\n');
    
    // Test connection
    const connection = await pool.getConnection();
    await connection.query('SELECT 1');
    connection.release();
    console.log('✓ Database connection successful\n');
    
    // Show all tables
    const tables = await all(`SELECT TABLE_NAME as name FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'railwaymanagement' ORDER BY TABLE_NAME`);
    console.log('Tables in railwaymanagement:');
    tables.forEach(t => console.log(`  - ${t.name}`));
    console.log('');
    
    // Count records in each table
    const tableNames = ['users', 'trains', 'bookings', 'payments', 'feedback'];
    for (const table of tableNames) {
      try {
        const count = await get(`SELECT COUNT(*) as c FROM ${table}`);
        console.log(`✓ ${table}: ${count?.c || 0} records`);
      } catch (e) {
        console.log(`✗ ${table}: Table does not exist yet`);
      }
    }
    
    console.log('\n✓ Verification complete!');
    process.exit(0);
  } catch (err) {
    console.error('✗ Error:', err.message);
    process.exit(1);
  }
}

verify();

