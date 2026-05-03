#!/bin/sh
set -e

echo "🎨 CarryLink Frontend - Starting..."

# Wait for backend to be ready
echo "⏳ Waiting for backend API..."
until curl -f http://backend:3001/api/health 2>/dev/null; do
  echo "Backend is unavailable - sleeping"
  sleep 3
done
echo "✅ Backend is ready!"

echo "🎉 Frontend initialization complete!"
echo "🚀 Starting Next.js application..."

# Execute the main command (npm run dev)
exec "$@"
