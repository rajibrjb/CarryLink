#!/bin/sh
set -e

echo "🚀 CarryLink Backend - Starting..."

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL..."
until pg_isready -h postgres -U carrylink; do
  echo "PostgreSQL is unavailable - sleeping"
  sleep 2
done
echo "✅ PostgreSQL is ready!"

# Wait for Redis to be ready
echo "⏳ Waiting for Redis..."
until redis-cli -h redis ping 2>/dev/null; do
  echo "Redis is unavailable - sleeping"
  sleep 2
done
echo "✅ Redis is ready!"

# Check if migrations have been run
echo "🔍 Checking database state..."

# Generate Prisma client (idempotent)
echo "📦 Generating Prisma Client..."
npx prisma generate

# Check if database is empty (first run)
# Strip Prisma-specific query params for psql compatibility
PSQL_URL="${DATABASE_URL%%\?*}"
TABLES=$(psql "$PSQL_URL" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';")

if [ "$TABLES" -eq "0" ]; then
  echo "🗄️  Database is empty. Running initial migration..."
  npx prisma migrate deploy
  echo "✅ Database initialized!"
else
  echo "✅ Database already initialized. Checking for new migrations..."
  npx prisma migrate deploy
  echo "✅ Migrations up to date!"
fi

# Optional: Seed data for development
if [ "$NODE_ENV" = "development" ]; then
  echo "🌱 Checking if seed data needed..."
  # Add seed logic here if needed
fi

echo "🎉 Backend initialization complete!"
echo "🚀 Starting NestJS application..."

# Execute the main command (npm run start:dev)
exec "$@"
