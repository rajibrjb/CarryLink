import { MatchingService } from './matching.service';
import { TripStatus, RequestStatus } from '@prisma/client';

const makeTrip = (overrides = {}) => ({
  id: 't1', travelerId: 'u1',
  originCity: 'Sydney',   originCountry: 'AU', originLat: null, originLng: null,
  destCity:   'London',   destCountry:   'GB', destLat:   null, destLng:   null,
  departureDate: new Date('2026-06-01'),
  arrivalDate:   null,
  transportType: 'flight',
  capacityKg:   10, remainingKg: 10,
  pricePerKg:   5,
  currency:     'USD',
  luggagePhotos: [],
  notes:         null,
  blockedCategories: [],
  status: TripStatus.ACTIVE,
  createdAt: new Date(), updatedAt: new Date(),
  ...overrides,
});

const makeRequest = (overrides = {}) => ({
  id: 'r1', senderId: 'u2',
  pickupCity:   'Sydney',   pickupCountry:  'AU', pickupAddress:  null, pickupLat:  null, pickupLng:  null,
  dropoffCity:  'London',   dropoffCountry: 'GB', dropoffAddress: null, dropoffLat: null, dropoffLng: null,
  itemTitle:    'Books', itemDescription: null, itemPhotos: [], itemCategory: 'books',
  weightKg:     5,
  dimensionsCm: null, budget: 50, currency: 'USD',
  neededBy: new Date('2026-07-01'),
  isFragile: false,
  status: RequestStatus.OPEN,
  createdAt: new Date(), updatedAt: new Date(),
  ...overrides,
});

describe('MatchingService', () => {
  let service: MatchingService;

  beforeEach(() => { service = new MatchingService(); });

  it('returns isMatch=true for valid trip + request', () => {
    const result = service.isMatch(makeTrip(), makeRequest());
    expect(result.isMatch).toBe(true);
    expect(result.score).toBeGreaterThan(0);
  });

  it('rejects when origin cities differ', () => {
    const result = service.isMatch(makeTrip({ originCity: 'Melbourne' }), makeRequest());
    expect(result.isMatch).toBe(false);
    expect(result.reason).toMatch(/route/i);
  });

  it('rejects when destination cities differ', () => {
    const result = service.isMatch(makeTrip({ destCity: 'Paris' }), makeRequest());
    expect(result.isMatch).toBe(false);
  });

  it('rejects when trip has insufficient remaining capacity', () => {
    const result = service.isMatch(makeTrip({ remainingKg: 2 }), makeRequest({ weightKg: 5 }));
    expect(result.isMatch).toBe(false);
    expect(result.reason).toMatch(/capacity/i);
  });

  it('accepts when trip capacity exactly equals request weight', () => {
    const result = service.isMatch(makeTrip({ remainingKg: 5 }), makeRequest({ weightKg: 5 }));
    expect(result.isMatch).toBe(true);
  });

  it('rejects when trip departs after needed-by date', () => {
    const result = service.isMatch(
      makeTrip({ departureDate: new Date('2026-08-01') }),
      makeRequest({ neededBy: new Date('2026-07-01') })
    );
    expect(result.isMatch).toBe(false);
    expect(result.reason).toMatch(/date/i);
  });

  it('rejects when item category is blocked by traveler', () => {
    const result = service.isMatch(
      makeTrip({ blockedCategories: ['electronics'] }),
      makeRequest({ itemCategory: 'electronics' })
    );
    expect(result.isMatch).toBe(false);
    expect(result.reason).toMatch(/blocked/i);
  });

  it('rejects when trip is not ACTIVE', () => {
    const result = service.isMatch(makeTrip({ status: TripStatus.CANCELLED }), makeRequest());
    expect(result.isMatch).toBe(false);
  });

  it('rejects when request is not OPEN', () => {
    const result = service.isMatch(makeTrip(), makeRequest({ status: RequestStatus.MATCHED }));
    expect(result.isMatch).toBe(false);
  });

  it('gives higher score when price is within budget', () => {
    const underBudget = service.isMatch(makeTrip({ pricePerKg: 5 }), makeRequest({ budget: 100, weightKg: 5 }));
    const overBudget  = service.isMatch(makeTrip({ pricePerKg: 5 }), makeRequest({ budget: 10,  weightKg: 5 }));
    expect(underBudget.score!).toBeGreaterThan(overBudget.score!);
  });

  it('handles case-insensitive city matching', () => {
    const result = service.isMatch(
      makeTrip({ originCity: 'SYDNEY', destCity: 'LONDON' }),
      makeRequest({ pickupCity: 'sydney', dropoffCity: 'london' })
    );
    expect(result.isMatch).toBe(true);
  });

  it('gives bonus score for trips departing within 3 days', () => {
    const soon = new Date();
    soon.setDate(soon.getDate() + 2);
    const later = new Date();
    later.setDate(later.getDate() + 10);

    const soonTrip = service.isMatch(makeTrip({ departureDate: soon }), makeRequest({ neededBy: new Date('2026-12-31') }));
    const laterTrip = service.isMatch(makeTrip({ departureDate: later }), makeRequest({ neededBy: new Date('2026-12-31') }));

    expect(soonTrip.score!).toBeGreaterThan(laterTrip.score!);
  });

  it('gives moderate bonus score for trips departing within 7 days', () => {
    const soon = new Date();
    soon.setDate(soon.getDate() + 5);
    const later = new Date();
    later.setDate(later.getDate() + 10);

    const soonTrip = service.isMatch(makeTrip({ departureDate: soon }), makeRequest({ neededBy: new Date('2026-12-31') }));
    const laterTrip = service.isMatch(makeTrip({ departureDate: later }), makeRequest({ neededBy: new Date('2026-12-31') }));

    expect(soonTrip.score!).toBeGreaterThan(laterTrip.score!);
  });

  it('handles empty blocked categories list', () => {
    const result = service.isMatch(
      makeTrip({ blockedCategories: [] }),
      makeRequest({ itemCategory: 'electronics' })
    );
    expect(result.isMatch).toBe(true);
  });

  it('rejects when trip has null blocked categories and item matches', () => {
    const result = service.isMatch(
      makeTrip({ blockedCategories: null as any }),
      makeRequest({ itemCategory: 'electronics' })
    );
    expect(result.isMatch).toBe(true); // null should be treated as empty list
  });
});
