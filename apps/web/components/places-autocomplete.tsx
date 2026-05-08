'use client';

import { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { unwrapApiData } from '@/lib/api-response';
import { Toast } from './toast';
import { Country, City } from 'country-state-city';

interface PlacesAutocompleteProps {
  label: string;
  value: string;
  onPlaceSelect: (place: {
    city: string;
    country: string;
    formattedAddress: string;
    lat?: number;
    lng?: number;
  }) => void;
  placeholder?: string;
  onManualInput?: (value: string) => void;
}

interface Prediction {
  placePrediction?: {
    place: string;
    placeId: string;
    text: {
      text: string;
    };
  };
  // Fallback for old API format
  description?: string;
  place_id?: string;
}

// Helper to normalize prediction format
function getPredictionText(prediction: Prediction): string {
  return prediction.placePrediction?.text?.text || prediction.description || '';
}

function getPredictionId(prediction: Prediction): string {
  return prediction.placePrediction?.placeId || prediction.place_id || '';
}

export function PlacesAutocomplete({
  label,
  value,
  onPlaceSelect,
  placeholder = "Search for a city...",
  onManualInput,
}: PlacesAutocompleteProps) {
  const [inputValue, setInputValue] = useState(value);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [useFallback, setUseFallback] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // State for fallback dropdown
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedCity, setSelectedCity] = useState('');

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchPredictions = async (input: string) => {
    if (!input || input.length < 2) {
      setPredictions([]);
      setShowDropdown(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await api.get('/places/autocomplete', {
        params: { input },
      });

      setPredictions(unwrapApiData(response.data) || []);
      setShowDropdown(true);
    } catch (err: any) {
      console.error('Error fetching predictions:', err);

      // Handle different error types
      if (err.response?.status === 401) {
        // User not authenticated - this shouldn't happen in AuthLayout
        setError('Please log in to search for locations');
        setPredictions([]);
        setShowDropdown(false);
      } else if (err.response?.status === 503 || err.response?.status === 502) {
        // Backend service unavailable
        setError('Location search unavailable. Using manual selection.');
        setUseFallback(true);
      } else {
        setError('Failed to fetch location suggestions');
        setPredictions([]);
        setShowDropdown(false);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    // Debounce API calls
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      fetchPredictions(newValue);
    }, 300);

    // Allow manual input if needed
    if (onManualInput) {
      onManualInput(newValue);
    }
  };

  const handlePredictionSelect = async (prediction: Prediction) => {
    const placeId = getPredictionId(prediction);
    const displayText = getPredictionText(prediction);

    setSelectedPlaceId(placeId);
    setIsFetchingDetails(true);
    setInputValue(displayText);

    try {
      const response = await api.get('/places/details', {
        params: { placeId },
      });

      onPlaceSelect(unwrapApiData(response.data));
      setShowDropdown(false);
    } catch (err) {
      console.error('Error fetching place details:', err);
      setError('Failed to load place details');
      setShowDropdown(true); // Keep dropdown open on error
    } finally {
      setIsFetchingDetails(false);
      setSelectedPlaceId(null);
    }
  };

  const handleCountryChange = (countryCode: string) => {
    setSelectedCountry(countryCode);
    setSelectedCity('');
  };

  const handleCityChange = (cityName: string) => {
    setSelectedCity(cityName);
    const countries = Country.getAllCountries();
    const country = countries.find(c => c.isoCode === selectedCountry);
    if (country && cityName) {
      setInputValue(`${cityName}, ${country.name}`);
      onPlaceSelect({
        city: cityName,
        country: country.name,
        formattedAddress: `${cityName}, ${country.name}`,
      });
    }
  };

  // Fallback to country-state-city dropdown
  if (useFallback) {
    const countries = Country.getAllCountries();
    const cities = selectedCountry
      ? City.getCitiesOfCountry(selectedCountry)
      : [];

    return (
      <>
        {error && (
          <Toast
            message={`⚠️ ${error}`}
            type="warning"
            onClose={() => setError(null)}
          />
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {label}
          </label>

          <div className="grid grid-cols-2 gap-3">
            {/* Country Dropdown */}
            <select
              value={selectedCountry}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">Select Country</option>
              {countries.map((country) => (
                <option key={country.isoCode} value={country.isoCode}>
                  {country.flag} {country.name}
                </option>
              ))}
            </select>

            {/* City Dropdown */}
            <select
              value={selectedCity}
              onChange={(e) => handleCityChange(e.target.value)}
              disabled={!selectedCountry}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">Select City</option>
              {cities?.map((city) => (
                <option key={city.name} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <p className="text-xs text-orange-600 mt-1">
            ⚠️ Fallback mode - Select country first, then city
          </p>
        </div>
      </>
    );
  }

  // Normal autocomplete mode
  return (
    <>
      {error && (
        <Toast
          message={`⚠️ ${error}`}
          type="warning"
          onClose={() => setError(null)}
        />
      )}
      <div ref={dropdownRef} className="relative">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
        <div className="relative">
          <input
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            placeholder={placeholder}
            disabled={isFetchingDetails}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
          {(isLoading || isFetchingDetails) && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
        </div>

        {/* Dropdown - Loading State */}
        {isLoading && inputValue.length >= 2 && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
            <div className="px-4 py-3 text-sm text-gray-500 flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <span>Searching cities...</span>
            </div>
          </div>
        )}

        {/* Dropdown - Results */}
        {!isLoading && showDropdown && predictions.length > 0 && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
            <div className="px-3 py-2 bg-gray-50 border-b text-xs text-gray-600 font-medium">
              {predictions.length} {predictions.length === 1 ? 'result' : 'results'} found
            </div>
            {predictions.map((prediction) => {
              const placeId = getPredictionId(prediction);
              const displayText = getPredictionText(prediction);
              const isBeingFetched = isFetchingDetails && selectedPlaceId === placeId;

              return (
                <button
                  key={placeId}
                  type="button"
                  onClick={() => handlePredictionSelect(prediction)}
                  disabled={isFetchingDetails}
                  className={`w-full text-left px-4 py-3 transition text-sm border-b last:border-b-0 focus:outline-none ${
                    isBeingFetched
                      ? 'bg-blue-100 cursor-wait'
                      : isFetchingDetails
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:bg-blue-50 focus:bg-blue-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isBeingFetched ? (
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <span className="text-lg">📍</span>
                    )}
                    <span className="text-gray-900">{displayText}</span>
                    {isBeingFetched && (
                      <span className="ml-auto text-xs text-blue-600">Loading details...</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Dropdown - No Results */}
        {!isLoading && showDropdown && predictions.length === 0 && inputValue.length >= 2 && (
          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
            <div className="px-4 py-3 text-sm text-gray-500 text-center">
              No cities found for "{inputValue}"
            </div>
          </div>
        )}

        <p className="text-xs mt-1">
          {isFetchingDetails ? (
            <span className="text-blue-600 flex items-center gap-1">
              <span className="inline-block w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></span>
              Fetching location details...
            </span>
          ) : isLoading ? (
            <span className="text-blue-600 flex items-center gap-1">
              <span className="inline-block w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></span>
              Searching cities...
            </span>
          ) : (
            <span className="text-gray-500">🌍 Start typing to search for cities worldwide</span>
          )}
        </p>
      </div>
    </>
  );
}
