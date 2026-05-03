/**
 * Seed script: creates demo data for development
 * - 2 specific users: rajib.mrn@gmail.com, rajib.mrn1@gmail.com
 * - 998 additional demo users with trips and requests
 * Usage: npm run prisma:seed (runs via ts-node prisma/seed.ts)
 */

import { JobStatus, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PASSWORD_HASH = bcrypt.hashSync('Demo1234!', 12);

// City pairs for generating trips and requests
const CITIES = [
  { city: 'New York', country: 'US', lat: 40.7128, lng: -74.006 },
  { city: 'Los Angeles', country: 'US', lat: 34.0522, lng: -118.2437 },
  { city: 'Chicago', country: 'US', lat: 41.8781, lng: -87.6298 },
  { city: 'Houston', country: 'US', lat: 29.7604, lng: -95.3698 },
  { city: 'Miami', country: 'US', lat: 25.7617, lng: -80.1918 },
  { city: 'San Francisco', country: 'US', lat: 37.7749, lng: -122.4194 },
  { city: 'London', country: 'GB', lat: 51.5074, lng: -0.1278 },
  { city: 'Paris', country: 'FR', lat: 48.8566, lng: 2.3522 },
  { city: 'Tokyo', country: 'JP', lat: 35.6762, lng: 139.6503 },
  { city: 'Berlin', country: 'DE', lat: 52.52, lng: 13.405 },
  { city: 'Sydney', country: 'AU', lat: -33.8688, lng: 151.2093 },
  { city: 'Toronto', country: 'CA', lat: 43.6532, lng: -79.3832 },
  { city: 'Singapore', country: 'SG', lat: 1.3521, lng: 103.8198 },
  { city: 'Dubai', country: 'AE', lat: 25.2048, lng: 55.2708 },
  { city: 'Amsterdam', country: 'NL', lat: 52.3676, lng: 4.9041 },
  { city: 'Seoul', country: 'KR', lat: 37.5665, lng: 126.978 },
  { city: 'Bangkok', country: 'TH', lat: 13.7563, lng: 100.5018 },
  { city: 'Istanbul', country: 'TR', lat: 41.0082, lng: 28.9784 },
  { city: 'Mumbai', country: 'IN', lat: 19.076, lng: 72.8777 },
  { city: 'San Jose', country: 'CR', lat: 9.9281, lng: -84.0907 },
];

const TRANSPORT_TYPES = ['flight', 'train', 'bus', 'car'];
const CATEGORIES = ['electronics', 'clothing', 'documents', 'food', 'accessories', 'books', 'toys', 'cosmetics'];
const ITEM_TITLES = [
  'Phone charger', 'Laptop bag', 'T-shirt pack', 'Documents', 'Headphones',
  'Shoes', 'Perfume', 'Notebook set', 'Watch', 'Sunglasses',
  'Camera lens', 'Wallet', 'Scarf', 'Cap', 'Jewelry box',
];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals: number): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function randomDate(daysMin: number, daysMax: number): Date {
  const now = new Date();
  const future = new Date(now);
  future.setDate(future.getDate() + randomInt(daysMin, daysMax));
  return future;
}

async function createSpecificUsers(): Promise<{ id: string; email: string }[]> {
  console.log('Creating 2 specific users...');

  const created: { id: string; email: string }[] = [];

  for (const [email, name, index] of [
    ['rajib.mrn@gmail.com', 'Rajib MRN', 0] as const,
    ['rajib.mrn1@gmail.com', 'Rajib MRN 2', 1] as const,
  ]) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log(`  User ${index + 1}: ${email} already exists (id=${existing.id})`);
      created.push({ id: existing.id, email });
      continue;
    }

    const user = await prisma.user.create({
      data: {
        email,
        fullName: name,
        passwordHash: PASSWORD_HASH,
        phone: `+1555${String(index + 1).padStart(7, '0')}`,
        kycStatus: 'VERIFIED' as const,
        rating: 4.5 + Math.random() * 0.5,
        totalReviews: randomInt(20, 100),
        bio: 'Trusted traveler on CarrySpace',
      },
    });

    created.push({ id: user.id, email });
    console.log(`  User ${index + 1}: ${email} (id=${user.id})`);

    // Each of these 2 users gets 5 trips and 5 requests
    // Create trips for this user
    for (let t = 0; t < 5; t++) {
      const origin = CITIES[randomInt(0, CITIES.length - 1)];
      let dest = CITIES[randomInt(0, CITIES.length - 1)];
      while (dest.city === origin.city) {
        dest = CITIES[randomInt(0, CITIES.length - 1)];
      }

      await prisma.trip.create({
        data: {
          travelerId: user.id,
          originCity: origin.city,
          originCountry: origin.country,
          originLat: origin.lat,
          originLng: origin.lng,
          destCity: dest.city,
          destCountry: dest.country,
          destLat: dest.lat,
          destLng: dest.lng,
          departureDate: randomDate(7, 90),
          arrivalDate: randomDate(8, 91),
          transportType: randomFrom(TRANSPORT_TYPES),
          capacityKg: randomFloat(5, 30, 1),
          remainingKg: randomFloat(5, 30, 1),
          pricePerKg: randomFloat(5, 25, 2),
          currency: 'USD',
          notes: 'Extra luggage space available',
          blockedCategories: [] as string[],
        },
      });
    }

    // Create requests for this user
    for (let r = 0; r < 5; r++) {
      const pickup = CITIES[randomInt(0, CITIES.length - 1)];
      let dropoff = CITIES[randomInt(0, CITIES.length - 1)];
      while (dropoff.city === pickup.city) {
        dropoff = CITIES[randomInt(0, CITIES.length - 1)];
      }

      await prisma.request.create({
        data: {
          senderId: user.id,
          pickupCity: pickup.city,
          pickupCountry: pickup.country,
          pickupLat: pickup.lat,
          pickupLng: pickup.lng,
          dropoffCity: dropoff.city,
          dropoffCountry: dropoff.country,
          dropoffLat: dropoff.lat,
          dropoffLng: dropoff.lng,
          itemTitle: randomFrom(ITEM_TITLES),
          itemCategory: randomFrom(CATEGORIES),
          weightKg: randomFloat(0.5, 10, 1),
          budget: randomFloat(20, 200, 2),
          currency: 'USD',
          neededBy: randomDate(3, 60),
          isFragile: Math.random() > 0.7,
        },
      });
    }
  }

  console.log('Done.\n');
  return created;
}

async function createCrossJobs(users: { id: string; email: string }[]) {
  if (users.length < 2) {
    console.log('Not enough specific users for cross-jobs.\n');
    return;
  }

  const [userA, userB] = users;
  console.log('Creating matched jobs between the two specific users...');

  // Scenario 1: userA posts a trip, userB posts a matching request → Job (userA = traveler, userB = sender)
  console.log('  Scenario A→B: userA travels, userB sends package');
  const tripA = await prisma.trip.create({
    data: {
      travelerId: userA.id,
      originCity: 'New York',
      originCountry: 'US',
      originLat: 40.7128,
      originLng: -74.006,
      destCity: 'Miami',
      destCountry: 'US',
      destLat: 25.7617,
      destLng: -80.1918,
      departureDate: randomDate(14, 60),
      arrivalDate: randomDate(15, 61),
      transportType: 'flight',
      capacityKg: 15,
      remainingKg: 15,
      pricePerKg: 12,
      currency: 'USD',
      notes: 'Extra luggage space available',
      blockedCategories: [] as string[],
    },
  });

  const requestB = await prisma.request.create({
    data: {
      senderId: userB.id,
      pickupCity: 'New York',
      pickupCountry: 'US',
      pickupLat: 40.7128,
      pickupLng: -74.006,
      dropoffCity: 'Miami',
      dropoffCountry: 'US',
      dropoffLat: 25.7617,
      dropoffLng: -80.1918,
      itemTitle: 'Gift box',
      itemCategory: 'accessories',
      weightKg: 2,
      budget: 50,
      currency: 'USD',
      neededBy: randomDate(20, 50),
      isFragile: false,
    },
  });

  const priceA = 24;
  const platformFeeA = priceA * 0.1;
  const travelerPayoutA = priceA - platformFeeA;

  const statusesA: JobStatus[] = ['PENDING', 'ACCEPTED', 'ACCEPTED', 'IN_TRANSIT', 'DELIVERED'];
  const jobA = await prisma.job.create({
    data: {
      tripId: tripA.id,
      requestId: requestB.id,
      travelerId: userA.id,
      senderId: userB.id,
      agreedPrice: priceA,
      platformFee: platformFeeA,
      travelerPayout: travelerPayoutA,
      currency: 'USD',
      status: randomFrom(statusesA),
    },
  });

  await prisma.message.createMany({
    data: [
      { jobId: jobA.id, senderId: userB.id, body: 'Hi! I need to send a gift box, can you help?', createdAt: new Date(Date.now() - 86400000 * 3) },
      { jobId: jobA.id, senderId: userB.id, body: 'It will be ready for pickup in New York next week.', createdAt: new Date(Date.now() - 86400000 * 2) },
      { jobId: jobA.id, senderId: userA.id, body: 'Sure, I have enough space in my luggage. What\'s inside?', createdAt: new Date(Date.now() - 86400000 * 1) },
      { jobId: jobA.id, senderId: userB.id, body: 'It\'s jewelry, fragile but well packaged. I\'ll make sure it\'s secure.', createdAt: new Date(Date.now() - 43200000) },
    ],
  });

  // Scenario 2: userB posts a trip, userA posts a matching request → Job (userB = traveler, userA = sender)
  console.log('  Scenario B→A: userB travels, userA sends package');
  const tripB = await prisma.trip.create({
    data: {
      travelerId: userB.id,
      originCity: 'London',
      originCountry: 'GB',
      originLat: 51.5074,
      originLng: -0.1278,
      destCity: 'Tokyo',
      destCountry: 'JP',
      destLat: 35.6762,
      destLng: 139.6503,
      departureDate: randomDate(21, 90),
      arrivalDate: randomDate(22, 91),
      transportType: 'flight',
      capacityKg: 20,
      remainingKg: 20,
      pricePerKg: 18,
      currency: 'USD',
      notes: 'Extra luggage space available',
      blockedCategories: [] as string[],
    },
  });

  const requestA = await prisma.request.create({
    data: {
      senderId: userA.id,
      pickupCity: 'London',
      pickupCountry: 'GB',
      pickupLat: 51.5074,
      pickupLng: -0.1278,
      dropoffCity: 'Tokyo',
      dropoffCountry: 'JP',
      dropoffLat: 35.6762,
      dropoffLng: 139.6503,
      itemTitle: 'Electronics',
      itemCategory: 'electronics',
      weightKg: 3.5,
      budget: 80,
      currency: 'USD',
      neededBy: randomDate(25, 70),
      isFragile: true,
    },
  });

  const priceB = 63;
  const platformFeeB = priceB * 0.1;
  const travelerPayoutB = priceB - platformFeeB;

  const statusesB: JobStatus[] = ['PENDING', 'ACCEPTED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'];
  const jobB = await prisma.job.create({
    data: {
      tripId: tripB.id,
      requestId: requestA.id,
      travelerId: userB.id,
      senderId: userA.id,
      agreedPrice: priceB,
      platformFee: platformFeeB,
      travelerPayout: travelerPayoutB,
      currency: 'USD',
      status: randomFrom(statusesB),
    },
  });

  await prisma.message.createMany({
    data: [
      { jobId: jobB.id, senderId: userA.id, body: 'Hello, I need to send some electronics to Tokyo. Is that possible?', createdAt: new Date(Date.now() - 86400000 * 5) },
      { jobId: jobB.id, senderId: userB.id, body: 'I\'m actually flying to Tokyo next month! What are you sending?', createdAt: new Date(Date.now() - 86400000 * 4) },
      { jobId: jobB.id, senderId: userA.id, body: 'A laptop and accessories. It\'s fragile so I need careful handling.', createdAt: new Date(Date.now() - 86400000 * 3) },
      { jobId: jobB.id, senderId: userB.id, body: 'No problem, I\'ll put it in my carry-on for extra safety.', createdAt: new Date(Date.now() - 86400000 * 2) },
      { jobId: jobB.id, senderId: userA.id, body: 'That would be great! Let me know when you need it picked up.', createdAt: new Date(Date.now() - 86400000) },
    ],
  });

  console.log('  Scenario A→B: Job created (id=%s, status=%s)', jobA.id, jobA.status);
  console.log('  Scenario B→A: Job created (id=%s, status=%s)', jobB.id, jobB.status);
  console.log('Done.\n');
}

async function createDemoUsers(count: number) {
  console.log(`Creating ${count} demo users with trips and requests...`);

  const firstNames = [
    'Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Jamie', 'Quinn',
    'Avery', 'Drew', 'Blake', 'Cameron', 'Dakota', 'Ellis', 'Frankie', 'Gray',
    'Harper', 'Indie', 'Jesse', 'Kit', 'Lane', 'Max', 'Nico', 'Oakley', 'Parker',
    'Reese', 'Sal', 'Skyler', 'Tegan', 'Uma', 'Val', 'Weston', 'Xan', 'Yael', 'Zion',
  ];
  const lastNames = [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
    'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
    'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
    'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  ];

  // Pre-create demo users in batches
  const createdUsers = [];
  const userBatch = [];

  for (let i = 0; i < count; i++) {
    const firstName = randomFrom(firstNames);
    const lastName = randomFrom(lastNames);
    const fullName = `${firstName} ${lastName}`;
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}+${i}@demomail.com`;

    const user = await prisma.user.create({
      data: {
        email,
        fullName,
        passwordHash: PASSWORD_HASH,
        phone: `+1555${String(i).padStart(7, '0')}`,
        kycStatus: 'VERIFIED' as const,
        rating: randomFloat(3.0, 5.0, 1),
        totalReviews: randomInt(0, 200),
      },
    });

    createdUsers.push(user);

    // Create every 50th user as a batch for progress logging
    if (createdUsers.length % 50 === 0) {
      console.log(`  Created ${createdUsers.length}/${count} users...`);
    }
  }

  console.log(`  Total users created: ${createdUsers.length}`);

  // Assign trips and requests to random users
  console.log('Assigning trips to demo users...');
  for (const user of createdUsers) {
    // Each user gets 0-3 trips (average ~1)
    const tripCount = Math.floor(Math.random() * 4);
    for (let t = 0; t < tripCount; t++) {
      const origin = randomFrom(CITIES);
      let dest = randomFrom(CITIES);
      while (dest.city === origin.city) {
        dest = randomFrom(CITIES);
      }

      await prisma.trip.create({
        data: {
          travelerId: user.id,
          originCity: origin.city,
          originCountry: origin.country,
          originLat: origin.lat,
          originLng: origin.lng,
          destCity: dest.city,
          destCountry: dest.country,
          destLat: dest.lat,
          destLng: dest.lng,
          departureDate: randomDate(7, 120),
          arrivalDate: randomDate(8, 121),
          transportType: randomFrom(TRANSPORT_TYPES),
          capacityKg: randomFloat(5, 30, 1),
          remainingKg: randomFloat(5, 30, 1),
          pricePerKg: randomFloat(5, 25, 2),
          currency: 'USD',
          notes: 'Extra luggage space available',
          blockedCategories: [] as string[],
        },
      });
    }
  }

  console.log('Assigning requests to demo users...');
  for (const user of createdUsers) {
    // Each user gets 0-3 requests (average ~1)
    const reqCount = Math.floor(Math.random() * 4);
    for (let r = 0; r < reqCount; r++) {
      const pickup = randomFrom(CITIES);
      let dropoff = randomFrom(CITIES);
      while (dropoff.city === pickup.city) {
        dropoff = randomFrom(CITIES);
      }

      await prisma.request.create({
        data: {
          senderId: user.id,
          pickupCity: pickup.city,
          pickupCountry: pickup.country,
          pickupLat: pickup.lat,
          pickupLng: pickup.lng,
          dropoffCity: dropoff.city,
          dropoffCountry: dropoff.country,
          dropoffLat: dropoff.lat,
          dropoffLng: dropoff.lng,
          itemTitle: randomFrom(ITEM_TITLES),
          itemCategory: randomFrom(CATEGORIES),
          weightKg: randomFloat(0.5, 10, 1),
          budget: randomFloat(20, 200, 2),
          currency: 'USD',
          neededBy: randomDate(3, 90),
          isFragile: Math.random() > 0.7,
        },
      });
    }
  }

  console.log(`Done. Created ${createdUsers.length} demo users.\n`);
}

async function main() {
  console.log('=== CarrySpace Demo Data Seeder ===\n');

  const start = Date.now();

  const specificUsers = await createSpecificUsers();
  await createCrossJobs(specificUsers);
  await createDemoUsers(998);

  const totalUsers = await prisma.user.count();
  const totalTrips = await prisma.trip.count();
  const totalRequests = await prisma.request.count();

  console.log('=== Summary ===');
  console.log(`Total users:    ${totalUsers}`);
  console.log(`Total trips:    ${totalTrips}`);
  console.log(`Total requests: ${totalRequests}`);
  console.log(`Elapsed:        ${((Date.now() - start) / 1000).toFixed(1)}s`);
}

main()
  .catch((e) => {
    console.error('Seeder failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
