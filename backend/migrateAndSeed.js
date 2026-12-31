/**
 * ==============================================================================
 * GlobalHealth / UNESCO Care Network — Master Migration & Sample Data Seeder
 * ==============================================================================
 * Creates all required application tables, indexes, and populates realistic
 * sample data for doctors, patients, appointments, prescriptions, and wallets.
 */

const fs = require('fs');
const path = require('path');
const defaultPool = require('./db');
require('dotenv').config();

async function migrateAndSeed(customPool = null) {
  const pool = customPool || defaultPool;
  console.log('\n============================================================');
  console.log('🚀 GlobalHealth: Initializing Database Migration & Seeding...');
  console.log('============================================================\n');

  let client;
  try {
    client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database successfully.\n');
  } catch (err) {
    console.error('❌ Connection Failed:', err.message);
    console.log('\n💡 Tip: If using Supabase Cloud, paste the contents of:');
    console.log('   "backend/migrations/master_seed_data.sql"');
    console.log('   into the Supabase SQL Editor:');
    console.log('   https://supabase.com/dashboard/project/rmfzydycexyuhqskklgu/sql\n');
    throw err;
  }

  try {
    console.log('📦 Applying Master Migration & Sample Data...');
    const sqlPath = path.join(__dirname, 'migrations', 'master_seed_data.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    // Execute the master SQL script
    await client.query(sqlContent);

    // Ensure upgrade columns & constraints exist even on previously initialized databases
    const upgradeStatements = [
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP',
      'ALTER TABLE doctors ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP',
      'ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_priority_check',
      "ALTER TABLE notifications ADD CONSTRAINT notifications_priority_check CHECK (priority IN ('low','normal','high','urgent'))",
    ];
    for (const stmt of upgradeStatements) {
      await client.query(stmt);
    }

    console.log('============================================================');
    console.log('🎉 Migration & Seeding Completed Successfully!');
    console.log('============================================================\n');
    console.log('🔑 TEST LOGIN CREDENTIALS (All use password: Test@123):');
    console.log('------------------------------------------------------------');
    console.log('👤 Patient Account:    patient@globalhealth.org');
    console.log('🩺 Doctor Specialist:  dr.elena@globalhealth.org');
    console.log('🚨 Emergency Doctor:   dr.amara@globalhealth.org');
    console.log('🛡️ Admin Account:      admin@globalhealth.org');
    console.log('------------------------------------------------------------\n');

    return { success: true };
  } catch (err) {
    console.error('❌ Migration Error:', err.message);
    throw err;
  } finally {
    if (client) client.release();
    if (!customPool && pool.end && !pool._isPGlite) await pool.end();
  }
}

// Enable standalone CLI execution
if (require.main === module) {
  migrateAndSeed().then(() => process.exit(0)).catch((err) => {
    console.error('Fatal execution error:', err.message);
    process.exit(1);
  });
}

module.exports = { migrateAndSeed };
