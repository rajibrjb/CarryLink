'use client';

import { useState, useEffect } from 'react';
import { Country, City } from 'country-state-city';

interface LocationSelectorProps {
  countryValue: string;
  cityValue: string;
  onCountryChange: (country: string) => void;
  onCityChange: (city: string) => void;
  label: string;
}

export function LocationSelector({
  countryValue,
  cityValue,
  onCountryChange,
  onCityChange,
  label,
}: LocationSelectorProps) {
  const [cities, setCities] = useState<any[]>([]);
  const countries = Country.getAllCountries();

  useEffect(() => {
    if (countryValue) {
      const selectedCountry = countries.find((c) => c.name === countryValue);
      if (selectedCountry) {
        const countryCities = City.getCitiesOfCountry(selectedCountry.isoCode);
        setCities(countryCities || []);
      }
    } else {
      setCities([]);
    }
  }, [countryValue]);

  const handleCountryChange = (value: string) => {
    onCountryChange(value);
    onCityChange(''); // Reset city when country changes
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} Country
        </label>
        <select
          value={countryValue}
          onChange={(e) => handleCountryChange(e.target.value)}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        >
          <option value="">Select a country</option>
          {countries.map((country) => (
            <option key={country.isoCode} value={country.name}>
              {country.flag} {country.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} City
        </label>
        <select
          value={cityValue}
          onChange={(e) => onCityChange(e.target.value)}
          disabled={!countryValue}
          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
        >
          <option value="">Select a city</option>
          {cities.map((city) => (
            <option key={city.name} value={city.name}>
              {city.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
