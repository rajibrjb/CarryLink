import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PlacesService } from './places.service';

@ApiTags('places')
@Controller('places')
export class PlacesController {
  constructor(private readonly placesService: PlacesService) {}

  /**
   * GET /api/places/autocomplete?input=Sydney
   * Returns city autocomplete suggestions
   * Public endpoint - no authentication required
   */
  @Get('autocomplete')
  @ApiOperation({ summary: 'Get city autocomplete suggestions' })
  async autocomplete(@Query('input') input: string) {
    if (!input || input.length < 2) {
      return [];
    }
    return this.placesService.autocomplete(input);
  }

  /**
   * GET /api/places/details?placeId=ChIJP3Sa8ziYEmsRUKgyFmh9AQM
   * Returns detailed place information (city, country, coordinates)
   * Public endpoint - no authentication required
   */
  @Get('details')
  @ApiOperation({ summary: 'Get place details by place ID' })
  async getPlaceDetails(@Query('placeId') placeId: string) {
    if (!placeId) {
      return { error: 'placeId is required' };
    }
    return this.placesService.getPlaceDetails(placeId);
  }
}
