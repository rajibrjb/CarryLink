# Google Maps API Setup Guide

The CarrySpace platform uses Google Maps Places API for city autocomplete functionality in trip and delivery request forms.

## Architecture

**Frontend → Backend API → Google Places API (New - v1)**

The frontend calls backend endpoints (`/api/places/*`) which proxy requests to the new Google Places API v1. This provides:
- 🔒 **Security** - API key stays on the server
- 💰 **Cost Control** - Backend can add rate limiting and caching
- 📊 **Monitoring** - Centralized usage tracking
- 🎯 **Flexibility** - Easy to switch providers

## Setup Instructions

### 1. Get a Google Maps API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to **APIs & Services** > **Credentials**
4. Click **Create Credentials** > **API Key**
5. Copy your API key

### 2. Enable Required APIs

Enable the following APIs for your project:

1. Go to **APIs & Services** > **Library**
2. Search for and enable:
   - **Places API (New)** - Required for autocomplete and place details

**Note:** We use the new Places API (v1) which provides better performance and features.

### 3. Configure API Key (Optional but Recommended)

For security, restrict your API key:

1. Go to **APIs & Services** > **Credentials**
2. Click on your API key
3. Under **Application restrictions**:
   - Select **None** or **IP addresses (web servers)** for backend usage
   - Add your server IP if restricting
4. Under **API restrictions**:
   - Select **Restrict key**
   - Choose: **Places API**
5. Click **Save**

### 4. Add API Key to Environment Variables

#### For Local Development:

Add to `/Volumes/sourcecode/Work/CarrySpace/.env` (backend only):
```bash
GOOGLE_MAPS_API_KEY="your_actual_api_key_here"
```

**Note:** The frontend no longer needs the API key. It calls the backend at `/api/places/autocomplete` and `/api/places/details`.

#### For Docker:

The API key is automatically loaded from the root `.env` file by the backend container.

### 5. Restart the Application

```bash
# If using Docker
docker-compose restart backend

# If running locally
cd backend
npm run start:dev
```

## API Endpoints

The backend provides these endpoints:

### `GET /api/places/autocomplete?input={query}`
Returns city autocomplete predictions.

**Example:**
```bash
curl http://localhost:3001/api/places/autocomplete?input=Sydney
```

**Response:**
```json
[
  {
    "description": "Sydney, New South Wales, Australia",
    "place_id": "ChIJP3Sa8ziYEmsRUKgyFmh9AQM"
  }
]
```

### `GET /api/places/details?placeId={id}`
Returns detailed place information.

**Example:**
```bash
curl http://localhost:3001/api/places/details?placeId=ChIJP3Sa8ziYEmsRUKgyFmh9AQM
```

**Response:**
```json
{
  "city": "Sydney",
  "country": "Australia",
  "formattedAddress": "Sydney NSW, Australia",
  "lat": -33.8688197,
  "lng": 151.2092955
}
```

## Pricing

Google Maps offers a generous free tier:
- **$200 free credit per month**
- **Places API (New)** Pricing:
  - Autocomplete (Per Session): $2.83 per 1000 requests
  - Place Details: $17 per 1000 requests
  - Text Search: $32 per 1000 requests
- Most small to medium projects stay within the free tier ($200 credit covers ~70,000 autocomplete requests/month)

## Features Enabled

With Google Maps API, users can:
- ✅ Search for cities worldwide with autocomplete
- ✅ Get accurate city and country names
- ✅ Get coordinates (latitude/longitude)
- 🔜 Future: Add distance calculations
- 🔜 Future: Add route visualization

## Troubleshooting

### "Google Maps API key not configured"

1. Verify the API key is correctly set in backend `.env` file
2. Restart the backend container: `docker-compose restart backend`
3. Check backend logs: `docker-compose logs backend`

### "Places API error: REQUEST_DENIED"

1. Ensure the Places API is enabled in Google Cloud Console
2. Check that your API key restrictions allow backend usage
3. Verify billing is enabled in Google Cloud

### Places not showing up

1. Check backend logs for API errors
2. Verify the API key has Places API enabled
3. Check Google Cloud Console for quota errors
4. Test the backend endpoint directly: `curl http://localhost:3001/api/places/autocomplete?input=test`

### Frontend shows fallback dropdown

The frontend falls back to country-state-city dropdowns if the backend API fails. Check:
1. Backend is running and healthy: `curl http://localhost:3001/api/health`
2. User is authenticated (Places endpoints require JWT token)
3. Backend logs for errors: `docker-compose logs backend`
