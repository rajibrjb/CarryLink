import { execSync } from 'child_process';

export default async function globalTeardown() {
  console.log('\n🧹 Cleaning up integration test environment...\n');

  try {
    // Stop and remove test containers
    execSync('docker-compose -f docker-compose.test.yml down', {
      stdio: 'inherit'
    });

    console.log('\n✅ Integration test environment cleaned up!\n');
  } catch (error) {
    console.error('\n❌ Failed to cleanup integration test environment:', error);
    // Don't throw - we want tests to complete even if cleanup fails
  }
}
