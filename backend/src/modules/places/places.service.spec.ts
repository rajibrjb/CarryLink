import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HttpException, HttpStatus } from '@nestjs/common';
import { PlacesService } from './places.service';
import axios from 'axios';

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
    it('returns autocomplete predictions when API succeeds', async () => {
      const mockResponse = {
        data: {
          status: 'OK',
          predictions: [
            {
              description: 'Sydney, New South Wales, Australia',
              place_id: 'ChIJP3Sa8ziYEmsRUKgyFmh9AQM',
            },
          ],
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.autocomplete('Sydney');

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://maps.googleapis.com/maps/api/place/autocomplete/json',
        {
          params: {
            input: 'Sydney',
            types: '(cities)',
            key: 'test-api-key',
          },
        },
      );
      expect(result).toEqual(mockResponse.data.predictions);
    });

    it('returns empty array for ZERO_RESULTS', async () => {
      const mockResponse = {
        data: {
          status: 'ZERO_RESULTS',
          predictions: [],
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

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
      const mockResponse = {
        data: {
          status: 'REQUEST_DENIED',
          error_message: 'Invalid API key',
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await expect(service.autocomplete('Sydney')).rejects.toThrow(
        new HttpException(
          'Google Maps API error: REQUEST_DENIED',
          HttpStatus.BAD_GATEWAY,
        ),
      );
    });

    it('throws HttpException on network error', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Network error'));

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
          status: 'OK',
          result: {
            address_components: [
              {
                long_name: 'Sydney',
                types: ['locality', 'political'],
              },
              {
                long_name: 'Australia',
                types: ['country', 'political'],
              },
            ],
            formatted_address: 'Sydney NSW, Australia',
            geometry: {
              location: {
                lat: -33.8688197,
                lng: 151.2092955,
              },
            },
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.getPlaceDetails('place-id');

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://maps.googleapis.com/maps/api/place/details/json',
        {
          params: {
            place_id: 'place-id',
            fields: 'address_components,formatted_address,geometry',
            key: 'test-api-key',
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
          status: 'OK',
          result: {
            address_components: [
              {
                long_name: 'California',
                types: ['administrative_area_level_1', 'political'],
              },
              {
                long_name: 'United States',
                types: ['country', 'political'],
              },
            ],
            formatted_address: 'California, USA',
            geometry: {
              location: {
                lat: 36.778259,
                lng: -119.417931,
              },
            },
          },
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.getPlaceDetails('place-id');

      expect(result.city).toBe('California');
      expect(result.country).toBe('United States');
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
      const mockResponse = {
        data: {
          status: 'INVALID_REQUEST',
        },
      };

      mockedAxios.get.mockResolvedValue(mockResponse);

      await expect(service.getPlaceDetails('invalid-id')).rejects.toThrow(
        new HttpException(
          'Google Maps API error: INVALID_REQUEST',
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
