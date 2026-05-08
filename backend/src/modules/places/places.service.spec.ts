import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HttpException, HttpStatus } from '@nestjs/common';
import { PlacesService } from './places.service';
import axios, { AxiosError } from 'axios';

// Mock axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('PlacesService', () => {
  let service: PlacesService;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        PlacesService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'GOOGLE_MAPS_API_KEY') return 'test-api-key';
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get(PlacesService);
    configService = module.get(ConfigService);
    jest.clearAllMocks();
  });

  describe('autocomplete', () => {
    it('returns autocomplete suggestions when API succeeds', async () => {
      const mockResponse = {
        data: {
          suggestions: [
            {
              text: { text: 'Sydney, NSW, Australia' },
              placeID: 'ChIJP3Sa8ziYEmsRUKgyFmh9AQM',
            },
          ],
        },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await service.autocomplete('Sydney');

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://places.googleapis.com/v1/places:autocomplete',
        {
          input: 'Sydney',
          includedPrimaryTypes: ['locality', 'administrative_area_level_1'],
          languageCode: 'en',
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': 'test-api-key',
          },
        },
      );
      expect(result).toEqual(mockResponse.data.suggestions);
    });

    it('returns empty array when no suggestions', async () => {
      const mockResponse = {
        data: { suggestions: [] },
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await service.autocomplete('NonExistentCity');

      expect(result).toEqual([]);
    });

    it('throws HttpException when API key not configured', async () => {
      // Create new service instance without API key
      const module = await Test.createTestingModule({
        providers: [
          PlacesService,
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn(() => null),
            },
          },
        ],
      }).compile();

      const serviceWithoutKey = module.get<PlacesService>(PlacesService);

      await expect(serviceWithoutKey.autocomplete('Sydney')).rejects.toThrow(
        new HttpException(
          'Google Maps API key not configured',
          HttpStatus.SERVICE_UNAVAILABLE,
        ),
      );
    });

    it('throws HttpException on API error status', async () => {
      const error = new AxiosError('Request failed');
      error.response = {
        data: { error: { message: 'Invalid API key' } },
        status: 400,
        headers: {},
        config: {} as any,
        statusText: 'Bad Request',
      };
      mockedAxios.post.mockRejectedValue(error);

      await expect(service.autocomplete('Sydney')).rejects.toThrow(
        new HttpException(
          'Google Maps API error: Invalid API key',
          HttpStatus.BAD_GATEWAY,
        ),
      );
    });

    it('throws HttpException on network error', async () => {
      mockedAxios.post.mockRejectedValue(new Error('Network error'));

      await expect(service.autocomplete('Sydney')).rejects.toThrow(
        new HttpException(
          'Failed to fetch autocomplete results',
          HttpStatus.INTERNAL_SERVER_ERROR,
        ),
      );
    });
  });

  describe('getPlaceDetails', () => {
    it('returns place details with city and country', async () => {
      const mockResponse = {
        data: {
          displayName: { text: 'Sydney' },
          formattedAddress: 'Sydney NSW, Australia',
          addressComponents: [
            {
              longText: 'Sydney',
              types: ['locality', 'political'],
            },
            {
              longText: 'New South Wales',
              types: ['administrative_area_level_1', 'political'],
            },
            {
              longText: 'Australia',
              types: ['country', 'political'],
            },
          ],
          location: {
            latitude: -33.8688197,
            longitude: 151.2092955,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.getPlaceDetails('place-id');

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://places.googleapis.com/v1/places/place-id',
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': 'test-api-key',
            'X-Goog-FieldMask': 'displayName,formattedAddress,addressComponents,location',
          },
        },
      );
      expect(result).toEqual({
        city: 'Sydney',
        country: 'Australia',
        formattedAddress: 'Sydney NSW, Australia',
        lat: -33.8688197,
        lng: 151.2092955,
      });
    });

    it('uses administrative_area_level_1 as fallback for city', async () => {
      const mockResponse = {
        data: {
          displayName: { text: 'California' },
          formattedAddress: 'California, USA',
          addressComponents: [
            {
              longText: 'California',
              types: ['administrative_area_level_1', 'political'],
            },
            {
              longText: 'United States',
              types: ['country', 'political'],
            },
          ],
          location: {
            latitude: 36.778259,
            longitude: -119.417931,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.getPlaceDetails('place-id');

      expect(result.city).toBe('California');
      expect(result.country).toBe('United States');
    });

    it('returns empty city when no locality or administrative_area_level_1 found', async () => {
      const mockResponse = {
        data: {
          displayName: { text: 'Some Place' },
          formattedAddress: 'Some Place, USA',
          addressComponents: [
            {
              longText: 'United States',
              types: ['country', 'political'],
            },
          ],
          location: {
            latitude: 0,
            longitude: 0,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.getPlaceDetails('place-id');

      expect(result.city).toBe('');
      expect(result.country).toBe('United States');
    });

    it('returns empty strings when addressComponents is missing', async () => {
      const mockResponse = {
        data: {
          displayName: { text: 'Mystery' },
          formattedAddress: '',
          location: {
            latitude: 0,
            longitude: 0,
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.getPlaceDetails('place-id');

      expect(result.city).toBe('');
      expect(result.country).toBe('');
      expect(result.formattedAddress).toBe('');
    });

    it('throws HttpException when API key not configured', async () => {
      // Create new service instance without API key
      const module = await Test.createTestingModule({
        providers: [
          PlacesService,
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn(() => null),
            },
          },
        ],
      }).compile();

      const serviceWithoutKey = module.get<PlacesService>(PlacesService);

      await expect(serviceWithoutKey.getPlaceDetails('place-id')).rejects.toThrow(
        new HttpException(
          'Google Maps API key not configured',
          HttpStatus.SERVICE_UNAVAILABLE,
        ),
      );
    });

    it('throws HttpException on API error status', async () => {
      const error = new AxiosError('Request failed');
      error.response = {
        data: { error: { message: 'Place not found' } },
        status: 400,
        headers: {},
        config: {} as any,
        statusText: 'Bad Request',
      };
      mockedAxios.get.mockRejectedValue(error);

      await expect(service.getPlaceDetails('invalid-id')).rejects.toThrow(
        new HttpException(
          'Google Maps API error: Place not found',
          HttpStatus.BAD_GATEWAY,
        ),
      );
    });

    it('throws HttpException on network error', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Network error'));

      await expect(service.getPlaceDetails('place-id')).rejects.toThrow(
        new HttpException(
          'Failed to fetch place details',
          HttpStatus.INTERNAL_SERVER_ERROR,
        ),
      );
    });
  });
});
