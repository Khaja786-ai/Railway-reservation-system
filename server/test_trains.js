// Quick test script to check trains in database
const { pool, all, get } = require('./db');

async function test() {
  try {
    console.log('Testing train data from railwaymanagement database...\n');
    
    // Get all trains
    const trains = await all(`SELECT * FROM trains ORDER BY number`);
    console.log(`Total trains found: ${trains.length}\n`);
    
    if (trains.length === 0) {
      console.log('⚠️ No trains found in database!');
      console.log('Please add trains to the trains table in MySQL.');
      process.exit(1);
    }
    
    console.log('Train data:');
    trains.forEach((t, i) => {
      console.log(`\n${i + 1}. Train:`);
      console.log(`   ID: ${t.id}`);
      console.log(`   Number: ${t.number}`);
      console.log(`   Name: ${t.name}`);
      console.log(`   Source: ${t.source}`);
      console.log(`   Destination: ${t.destination}`);
      console.log(`   Depart: ${t.depart}`);
      console.log(`   Arrive: ${t.arrive}`);
      console.log(`   Fare: ${t.fare}`);
      console.log(`   Seats: ${t.seats}`);
    });
    
    console.log('\n✅ Database connection and data looks good!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    console.error(err);
    process.exit(1);
  }
}

test();

