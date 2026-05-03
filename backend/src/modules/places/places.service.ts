import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError } from 'axios';

export interface PlaceAutocompleteResult {
  city: string;
  country: string;
  formattedAddress: string;
  lat?: number;
  lng?: number;
}

@Injectable()
export class PlacesService {
  private readonly apiKey: string;
  private readonly baseUrl = 'https://places.googleapis.com/v1';

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GOOGLE_MAPS_API_KEY');
  }

  /**
   * Autocomplete city search using Google Places API (New)
   */
  async autocomplete(input: string): Promise<any[]> {
    if (!this.apiKey) {
      throw new HttpException(
        'Google Maps API key not configured',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/places:autocomplete`,
        {
          input,
          includedPrimaryTypes: ['locality', 'administrative_area_level_1'],
          languageCode: 'en',
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': this.apiKey,
          },
        },
      );

      return response.data.suggestions || [];
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data) {
        throw new HttpException(
          `Google Maps API error: ${error.response.data.error?.message || 'Unknown error'}`,
          HttpStatus.BAD_GATEWAY,
        );
      }

      throw new HttpException(
        'Failed to fetch autocomplete results',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get place details by place ID using Google Places API (New)
   */
  async getPlaceDetails(placeId: string): Promise<PlaceAutocompleteResult> {
    if (!this.apiKey) {
      throw new HttpException(
        'Google Maps API key not configured',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/places/${placeId}`,
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': this.apiKey,
            'X-Goog-FieldMask': 'displayName,formattedAddress,addressComponents,location',
          },
        },
      );

      const place = response.data;
      let city = '';
      let country = '';

      // Extract city and country from address components
      for (const component of place.addressComponents || []) {
        const types = component.types;

        if (types.includes('locality')) {
          city = component.longText;
        } else if (types.includes('administrative_area_level_1') && !city) {
          city = component.longText;
        }

        if (types.includes('country')) {
          country = component.longText;
        }
      }

      return {
        city,
        country,
        formattedAddress: place.formattedAddress || '',
        lat: place.location?.latitude,
        lng: place.location?.longitude,
      };
    } catch (error) {
      if (error instanceof AxiosError && error.response?.data) {
        throw new HttpException(
          `Google Maps API error: ${error.response.data.error?.message || 'Unknown error'}`,
          HttpStatus.BAD_GATEWAY,
        );
      }

      throw new HttpException(
        'Failed to fetch place details',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
