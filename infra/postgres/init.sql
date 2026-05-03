-- PostgreSQL initialization script for CarryLink
-- This script runs once when the container is first created

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- for fuzzy text search

-- Set timezone
SET timezone = 'UTC';

-- Log initialization
SELECT 'CarryLink database initialized' AS status;
