const { Client } = require('pg');
require('dotenv').config();

async function initDatabase() {
  const client = new Client({
    host: process.env.db__host || 'localhost',
    port: Number.parseInt(process.env.db__port || '5432', 10),
    user: process.env.db__username || 'postgres',
    password: process.env.db__password || 'root',
    database: process.env.db__database || 'rate_limiter',
  });

  try {
    console.log('Connecting to database...');
    console.log(`  Host: ${client.host}`);
    console.log(`  Port: ${client.port}`);
    console.log(`  User: ${client.user}`);
    console.log(`  Database: ${client.database}`);

    await client.connect();
    console.log('Connected successfully\n');

    console.log('Creating tables if not exist...');

    // Create rate_limit_defaults table
    await client.query(`
      CREATE TABLE IF NOT EXISTS rate_limit_defaults (
        id SERIAL PRIMARY KEY,
        algorithm VARCHAR(50) NOT NULL,
        rate_limit INTEGER NOT NULL,
        burst_limit INTEGER NOT NULL,
        window_size_seconds INTEGER NOT NULL,
        soft_limit_pct DECIMAL(3,2),
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
    console.log('Table rate_limit_defaults created/verified');

    // Create tenant_rate_limit_configs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tenant_rate_limit_configs (
        id SERIAL PRIMARY KEY,
        tenant_id VARCHAR(255) NOT NULL UNIQUE,
        algorithm VARCHAR(50) NOT NULL,
        rate_limit INTEGER NOT NULL,
        burst_limit INTEGER NOT NULL,
        window_size_seconds INTEGER NOT NULL,
        soft_limit_pct DECIMAL(3,2),
        status VARCHAR(20) NOT NULL,
        global_override BOOLEAN NOT NULL DEFAULT false,
        fail_closed BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
    console.log('Table tenant_rate_limit_configs created/verified\n');

    console.log('Inserting default rate limit config...');
    await client.query(`
      INSERT INTO rate_limit_defaults (
        algorithm,
        rate_limit,
        burst_limit,
        window_size_seconds,
        soft_limit_pct,
        created_at,
        updated_at
      )
      VALUES ('TOKEN_BUCKET', 100, 120, 60, 0.85, NOW(), NOW())
      ON CONFLICT DO NOTHING
    `);
    console.log('Default config inserted');

    console.log('Inserting sample tenant config...');
    await client.query(`
      INSERT INTO tenant_rate_limit_configs (
        tenant_id,
        algorithm,
        rate_limit,
        burst_limit,
        window_size_seconds,
        soft_limit_pct,
        status,
        global_override,
        fail_closed,
        created_at,
        updated_at
      )
      VALUES ('1001', 'TOKEN_BUCKET', 500, 600, 60, 0.85, 'ACTIVE', false, false, NOW(), NOW())
      ON CONFLICT DO NOTHING
    `);
    console.log('Sample tenant config inserted');

    console.log('\n✅ Database initialization completed successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

await initDatabase().catch(console.error);
