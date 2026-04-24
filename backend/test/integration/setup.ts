import { execSync } from 'child_process';

export default async function globalSetup() {
  console.log('\n🚀 Starting integration test environment...\n');

  try {
    // Start test DB container
    console.log('Starting test database container...');
    execSync('docker-compose -f docker-compose.test.yml up -d --wait', {
      stdio: 'inherit'
    });

    // Set test database URL
    process.env.DATABASE_URL = 'postgresql://carrylink:carrylink_secret@localhost:5433/carrylink_test';
    process.env.REDIS_URL = 'redis://localhost:6380';

    // Run migrations against test DB
    console.log('\nRunning database migrations...');
    execSync('npx prisma migrate deploy', {
      env: process.env,
      stdio: 'inherit',
      cwd: process.cwd() + '/backend'
    });

    console.log('\n✅ Integration test environment ready!\n');
  } catch (error) {
    console.error('\n❌ Failed to setup integration test environment:', error);
    throw error;
  }
}
