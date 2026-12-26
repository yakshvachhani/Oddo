// ============================================================
// Prisma Seed — Cities & Activities
// Owner: Yaksh
// Run: npm run db:seed (localhost databases only)
// ============================================================
// Provides 20 cities across 12+ countries and 10+ activities
// each so the app has real data to demonstrate immediately.
//
// WARNING: deletes every trip, itinerary, budget item, city and
// activity first, so it must never run against Supabase.
// ============================================================

import { PrismaClient } from '@prisma/client'
import { findNonLocalUrls } from '../scripts/local-db-guard.cjs'

// Checked here, not in package.json, so running this file directly is covered too
const notLocal: string[] = findNonLocalUrls(process.env)
if (notLocal.length > 0) {
  console.error(
    `\nRefusing to seed: ${notLocal.join(' and ')} must be set and point at localhost.\n` +
      'Seeding deletes every trip, city and activity in the database first.\n'
  )
  process.exit(1)
}

const prisma = new PrismaClient()

const cities = [
  {
    name: 'Tokyo',
    country: 'Japan',
    countryCode: 'JP',
    description: 'Japan\'s bustling capital blends ultramodern and traditional culture — neon-lit skyscrapers, historic temples, world-class cuisine, and a vibrant nightlife.',
    imageUrl: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
    activities: [
      { name: 'Senso-ji Temple', category: 'CULTURE', durationMinutes: 90, estimatedCost: 0, rating: 4.8, description: 'Tokyo\'s oldest and most significant temple, a stunning example of Buddhist architecture.', address: '2-3-1 Asakusa, Taito, Tokyo', imageUrl: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?w=600' },
      { name: 'Tsukiji Outer Market', category: 'FOOD', durationMinutes: 120, estimatedCost: 30, rating: 4.7, description: 'A foodie paradise with fresh seafood, sushi, and Japanese street food.', address: '4-16-2 Tsukiji, Chuo, Tokyo', imageUrl: 'https://images.unsplash.com/photo-1590764987847-7a8a18854e7b?w=600' },
      { name: 'Shibuya Crossing', category: 'SIGHTSEEING', durationMinutes: 30, estimatedCost: 0, rating: 4.6, description: 'The world\'s busiest pedestrian crossing, iconic symbol of modern Tokyo.', address: 'Shibuya, Tokyo', imageUrl: 'https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=600' },
      { name: 'teamLab Borderless', category: 'CULTURE', durationMinutes: 180, estimatedCost: 32, rating: 4.9, description: 'Mind-bending digital art museum where you wander through immersive worlds of light.', address: 'Odaiba, Tokyo', imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600' },
      { name: 'Akihabara District', category: 'SHOPPING', durationMinutes: 150, estimatedCost: 50, rating: 4.5, description: 'The world capital of anime, manga, and electronics shopping.', address: 'Akihabara, Chiyoda, Tokyo', imageUrl: 'https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?w=600' },
      { name: 'Meiji Shrine', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 0, rating: 4.7, description: 'A tranquil Shinto shrine dedicated to Emperor Meiji, surrounded by a forested area.', address: '1-1 Yoyogikamizonocho, Shibuya, Tokyo', imageUrl: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=600' },
      { name: 'Ramen Museum', category: 'FOOD', durationMinutes: 90, estimatedCost: 20, rating: 4.6, description: 'Eight famous ramen shops from across Japan in a retro-themed underground food court.', address: '2-14-21 Shin-Yokohama, Kohoku, Yokohama', imageUrl: 'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=600' },
      { name: 'Mount Fuji Day Trip', category: 'ADVENTURE', durationMinutes: 480, estimatedCost: 80, rating: 4.9, description: 'Day trip to Japan\'s iconic volcano. Hike to the summit for breathtaking views.', address: 'Fujisan, Yamanashi', imageUrl: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600' },
      { name: 'Onsen Spa Experience', category: 'WELLNESS', durationMinutes: 120, estimatedCost: 25, rating: 4.8, description: 'Soak in traditional Japanese hot spring baths for relaxation and rejuvenation.', address: 'Oedo-Onsen Monogatari, Odaiba, Tokyo', imageUrl: 'https://images.unsplash.com/photo-1605271082978-2f35d6c1ed4a?w=600' },
      { name: 'Harajuku Takeshita Street', category: 'SHOPPING', durationMinutes: 90, estimatedCost: 40, rating: 4.5, description: 'Iconic street famous for quirky fashion, crepes, and youth subculture.', address: 'Takeshita Street, Harajuku, Tokyo', imageUrl: 'https://images.unsplash.com/photo-1492571350019-22de08371fd3?w=600' },
    ],
  },
  {
    name: 'Paris',
    country: 'France',
    countryCode: 'FR',
    description: 'The City of Light captivates with its iconic Eiffel Tower, world-class museums, romantic boulevards, and legendary cuisine.',
    imageUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800',
    latitude: 48.8566,
    longitude: 2.3522,
    timezone: 'Europe/Paris',
    activities: [
      { name: 'Eiffel Tower', category: 'SIGHTSEEING', durationMinutes: 120, estimatedCost: 26, rating: 4.8, description: 'Climb or take the lift up Paris\'s iron lady for panoramic city views.', address: 'Champ de Mars, 5 Avenue Anatole, Paris', imageUrl: 'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?w=600' },
      { name: 'Louvre Museum', category: 'CULTURE', durationMinutes: 240, estimatedCost: 22, rating: 4.9, description: 'World\'s largest art museum and home to the Mona Lisa.', address: 'Rue de Rivoli, Paris', imageUrl: 'https://images.unsplash.com/photo-1565099824688-e93eb20fe622?w=600' },
      { name: 'Montmartre & Sacré-Cœur', category: 'SIGHTSEEING', durationMinutes: 150, estimatedCost: 0, rating: 4.7, description: 'Bohemian hilltop neighbourhood with stunning basilica and artist culture.', address: 'Montmartre, Paris', imageUrl: 'https://images.unsplash.com/photo-1581022502042-9bc4b32c7c1a?w=600' },
      { name: 'Seine River Cruise', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 15, rating: 4.7, description: 'Relaxing boat cruise offering unique views of Paris\'s iconic landmarks.', address: 'Port de la Bourdonnais, Paris', imageUrl: 'https://images.unsplash.com/photo-1499856871958-5b9357976b82?w=600' },
      { name: 'French Patisserie Tour', category: 'FOOD', durationMinutes: 180, estimatedCost: 40, rating: 4.8, description: 'Guided walk through Paris\'s best bakeries tasting croissants, eclairs and macarons.', address: 'Le Marais, Paris', imageUrl: 'https://images.unsplash.com/photo-1530610476181-d83430b64dcd?w=600' },
      { name: 'Versailles Day Trip', category: 'CULTURE', durationMinutes: 360, estimatedCost: 45, rating: 4.8, description: 'Day trip to the opulent Palace of Versailles and its magnificent gardens.', address: 'Place d\'Armes, Versailles', imageUrl: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?w=600' },
      { name: 'Musée d\'Orsay', category: 'CULTURE', durationMinutes: 180, estimatedCost: 21, rating: 4.8, description: 'Impressionist masterpieces including Monet, Renoir, and Van Gogh in a stunning railway station.', address: '1 Rue de la Légion d\'Honneur, Paris', imageUrl: 'https://images.unsplash.com/photo-1566378246598-5b11a0d486cc?w=600' },
      { name: 'Champs-Élysées & Arc de Triomphe', category: 'SIGHTSEEING', durationMinutes: 90, estimatedCost: 13, rating: 4.6, description: 'Stroll the world\'s most famous avenue and climb the Arc for views.', address: 'Champs-Élysées, Paris', imageUrl: 'https://images.unsplash.com/photo-1543349689-9a4d426bee8e?w=600' },
      { name: 'Wine & Cheese Tasting', category: 'FOOD', durationMinutes: 120, estimatedCost: 55, rating: 4.9, description: 'Expert-led tasting of French wines paired with artisan cheeses.', address: 'Saint-Germain-des-Prés, Paris', imageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600' },
      { name: 'Centre Pompidou', category: 'CULTURE', durationMinutes: 150, estimatedCost: 20, rating: 4.6, description: 'Modern art museum in an iconic inside-out building with contemporary works.', address: 'Place Georges-Pompidou, Paris', imageUrl: 'https://images.unsplash.com/photo-1503917988258-f87a78e3c995?w=600' },
    ],
  },
  {
    name: 'New York City',
    country: 'United States',
    countryCode: 'US',
    description: 'The city that never sleeps — a global icon of ambition and culture with world-class museums, diverse neighbourhoods, and a legendary skyline.',
    imageUrl: 'https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?w=800',
    latitude: 40.7128,
    longitude: -74.0060,
    timezone: 'America/New_York',
    activities: [
      { name: 'Central Park Walking Tour', category: 'SIGHTSEEING', durationMinutes: 120, estimatedCost: 0, rating: 4.8, description: 'Explore NYC\'s 843-acre urban oasis on foot, discovering hidden gems and iconic spots.', address: 'Central Park, Manhattan, New York', imageUrl: 'https://images.unsplash.com/photo-1568515387631-8b650bbcdb90?w=600' },
      { name: 'Empire State Building', category: 'SIGHTSEEING', durationMinutes: 90, estimatedCost: 44, rating: 4.7, description: 'Visit the observation deck of NYC\'s most iconic skyscraper for sweeping city views.', address: '20 W 34th St, New York', imageUrl: 'https://images.unsplash.com/photo-1555109307-f7d9da25c244?w=600' },
      { name: 'MoMA (Museum of Modern Art)', category: 'CULTURE', durationMinutes: 180, estimatedCost: 25, rating: 4.8, description: 'World-renowned modern art collection including Warhol, Picasso, and Pollock.', address: '11 W 53rd St, New York', imageUrl: 'https://images.unsplash.com/photo-1587483166702-bf9aa66bd791?w=600' },
      { name: 'Brooklyn Bridge Walk', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 0, rating: 4.8, description: 'Walk across the iconic 1883 suspension bridge for amazing Manhattan skyline views.', address: 'Brooklyn Bridge, New York', imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600' },
      { name: 'Chelsea Market Food Hall', category: 'FOOD', durationMinutes: 90, estimatedCost: 25, rating: 4.6, description: 'Iconic indoor food market with diverse cuisines, artisan goods, and trendy eateries.', address: '75 9th Ave, New York', imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600' },
      { name: 'Statue of Liberty & Ellis Island', category: 'SIGHTSEEING', durationMinutes: 300, estimatedCost: 24, rating: 4.8, description: 'Take the ferry to visit Lady Liberty and explore America\'s immigration history.', address: 'Liberty Island, New York Harbor', imageUrl: 'https://images.unsplash.com/photo-1504214208698-ea1916a2195a?w=600' },
      { name: 'Broadway Show', category: 'CULTURE', durationMinutes: 180, estimatedCost: 120, rating: 4.9, description: 'Experience the magic of a live Broadway performance in the Theatre District.', address: 'Theatre District, Midtown Manhattan', imageUrl: 'https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?w=600' },
      { name: 'High Line Park', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 0, rating: 4.7, description: 'Elevated linear park built on a former freight rail line with art and city views.', address: 'The High Line, Manhattan', imageUrl: 'https://images.unsplash.com/photo-1543791046-68d36df4e3d7?w=600' },
      { name: 'Pizza Tour of NYC', category: 'FOOD', durationMinutes: 150, estimatedCost: 35, rating: 4.7, description: 'Guided walking tour of NYC\'s most legendary pizzerias and their signature pies.', address: 'Little Italy, Manhattan', imageUrl: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600' },
      { name: 'Times Square at Night', category: 'SIGHTSEEING', durationMinutes: 45, estimatedCost: 0, rating: 4.5, description: 'Experience the sensory overload of the Crossroads of the World after dark.', address: 'Times Square, Manhattan', imageUrl: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?w=600' },
    ],
  },
  {
    name: 'Bali',
    country: 'Indonesia',
    countryCode: 'ID',
    description: 'The Island of the Gods enchants with lush rice terraces, sacred temples, vibrant arts, serene beaches, and spiritual culture.',
    imageUrl: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800',
    latitude: -8.3405,
    longitude: 115.0920,
    timezone: 'Asia/Makassar',
    activities: [
      { name: 'Tegallalang Rice Terraces', category: 'SIGHTSEEING', durationMinutes: 90, estimatedCost: 5, rating: 4.7, description: 'Stunning UNESCO-listed rice paddies carved into the hillside north of Ubud.', address: 'Tegallalang, Ubud, Bali', imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600' },
      { name: 'Uluwatu Temple Sunset', category: 'CULTURE', durationMinutes: 120, estimatedCost: 4, rating: 4.8, description: 'Clifftop temple with dramatic ocean views and traditional Kecak fire dance at sunset.', address: 'Pecatu, South Kuta, Bali', imageUrl: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=600' },
      { name: 'Mount Batur Sunrise Hike', category: 'ADVENTURE', durationMinutes: 360, estimatedCost: 35, rating: 4.8, description: 'Pre-dawn hike up an active volcano for breathtaking sunrise views over the caldera lake.', address: 'Kintamani, Bangli, Bali', imageUrl: 'https://images.unsplash.com/photo-1544979590-37e9b47eb705?w=600' },
      { name: 'Balinese Cooking Class', category: 'FOOD', durationMinutes: 240, estimatedCost: 40, rating: 4.9, description: 'Learn to prepare traditional Balinese dishes using fresh local spices and ingredients.', address: 'Ubud, Bali', imageUrl: 'https://images.unsplash.com/photo-1589308078059-be1415eab4c3?w=600' },
      { name: 'Seminyak Beach', category: 'WELLNESS', durationMinutes: 240, estimatedCost: 0, rating: 4.6, description: 'Relax on Bali\'s trendiest beach with beach clubs, sunsets, and world-class surf.', address: 'Seminyak, Kuta, Bali', imageUrl: 'https://images.unsplash.com/photo-1520338801623-fd3d453f0688?w=600' },
      { name: 'Ubud Monkey Forest', category: 'SIGHTSEEING', durationMinutes: 90, estimatedCost: 4, rating: 4.5, description: 'Natural sanctuary housing over 700 Balinese long-tailed monkeys amid ancient temples.', address: 'Jl. Monkey Forest, Ubud, Bali', imageUrl: 'https://images.unsplash.com/photo-1580748141549-71748dbe0bdc?w=600' },
      { name: 'Traditional Balinese Massage', category: 'WELLNESS', durationMinutes: 90, estimatedCost: 20, rating: 4.8, description: 'Rejuvenating full-body massage using traditional techniques and aromatic oils.', address: 'Ubud, Bali', imageUrl: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600' },
      { name: 'White Water Rafting Ayung River', category: 'ADVENTURE', durationMinutes: 180, estimatedCost: 35, rating: 4.7, description: 'Thrilling white water rafting through lush jungle and dramatic gorges.', address: 'Ayung River, Ubud, Bali', imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600' },
      { name: 'Tanah Lot Temple', category: 'CULTURE', durationMinutes: 90, estimatedCost: 3, rating: 4.7, description: 'Iconic sea temple perched on a rock formation, most photographed spot in Bali.', address: 'Beraban, Kediri, Tabanan, Bali', imageUrl: 'https://images.unsplash.com/photo-1570789210967-2cac24afeb00?w=600' },
      { name: 'Bali Arts Market', category: 'SHOPPING', durationMinutes: 120, estimatedCost: 30, rating: 4.5, description: 'Vibrant market selling handcrafted batik, woodcarvings, silver jewellery, and textiles.', address: 'Sukawati Market, Gianyar, Bali', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
    ],
  },
  {
    name: 'Barcelona',
    country: 'Spain',
    countryCode: 'ES',
    description: 'Catalonia\'s vibrant capital dazzles with Gaudí\'s architecture, sun-drenched beaches, world-class tapas, and an electric nightlife.',
    imageUrl: 'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?w=800',
    latitude: 41.3851,
    longitude: 2.1734,
    timezone: 'Europe/Madrid',
    activities: [
      { name: 'Sagrada Família', category: 'CULTURE', durationMinutes: 120, estimatedCost: 26, rating: 4.9, description: 'Gaudí\'s breathtaking unfinished masterpiece, a UNESCO World Heritage basilica.', address: 'C/ de Mallorca, 401, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600' },
      { name: 'Park Güell', category: 'SIGHTSEEING', durationMinutes: 90, estimatedCost: 10, rating: 4.7, description: 'Gaudi\'s whimsical park with mosaic sculptures and panoramic views of Barcelona.', address: 'Carrer d\'Olot, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1529551739587-e242c564f727?w=600' },
      { name: 'La Boqueria Market', category: 'FOOD', durationMinutes: 90, estimatedCost: 20, rating: 4.6, description: 'Iconic covered market overflowing with fresh produce, seafood, tapas, and local delicacies.', address: 'La Rambla, 91, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600' },
      { name: 'Gothic Quarter Walk', category: 'SIGHTSEEING', durationMinutes: 120, estimatedCost: 0, rating: 4.7, description: 'Wander through 2000 years of history in the medieval labyrinth of Barri Gòtic.', address: 'Barri Gòtic, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1532775048598-5d31ba08e95d?w=600' },
      { name: 'Barceloneta Beach', category: 'WELLNESS', durationMinutes: 180, estimatedCost: 0, rating: 4.5, description: 'Barcelona\'s most popular urban beach perfect for swimming, sunbathing, and seafood.', address: 'Barceloneta, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1580518337843-f959e992563b?w=600' },
      { name: 'Tapas & Wine Tour', category: 'FOOD', durationMinutes: 210, estimatedCost: 60, rating: 4.8, description: 'Evening tour of the city\'s best tapas bars with wine and local guide.', address: 'El Born, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600' },
      { name: 'Camp Nou Stadium Tour', category: 'CULTURE', durationMinutes: 90, estimatedCost: 26, rating: 4.7, description: 'Behind-the-scenes tour of FC Barcelona\'s legendary stadium.', address: 'C/ d\'Arístides Maillol, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1589820296156-2454bb8a6ad1?w=600' },
      { name: 'Palau de la Música Concert', category: 'CULTURE', durationMinutes: 120, estimatedCost: 45, rating: 4.9, description: 'Attend a concert in the most ornate modernista concert hall in the world.', address: 'C/ Palau de la Música, 4, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1508997449629-303059a039c0?w=600' },
      { name: 'Cable Car to Montjuïc', category: 'ADVENTURE', durationMinutes: 90, estimatedCost: 14, rating: 4.6, description: 'Take the scenic cable car up to Montjuïc for panoramic views and the old castle.', address: 'Montjuïc, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1583329620487-da7116ee84dd?w=600' },
      { name: 'Picasso Museum', category: 'CULTURE', durationMinutes: 120, estimatedCost: 14, rating: 4.6, description: 'One of the most extensive collections of early Picasso works in the world.', address: 'Carrer de Montcada, 15-23, Barcelona', imageUrl: 'https://images.unsplash.com/photo-1580151485000-0a4a55f5c2ad?w=600' },
    ],
  },
  {
    name: 'London',
    country: 'United Kingdom',
    countryCode: 'GB',
    description: 'A dynamic world city where history meets modernity — royal palaces, world-class museums, iconic landmarks, and a legendary pub culture.',
    imageUrl: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    activities: [
      { name: 'Tower of London', category: 'CULTURE', durationMinutes: 180, estimatedCost: 32, rating: 4.7, description: 'Historic castle housing the Crown Jewels and nearly 1000 years of royal history.', address: 'Tower Hill, London', imageUrl: 'https://images.unsplash.com/photo-1539650116574-75c0c6d45d49?w=600' },
      { name: 'British Museum', category: 'CULTURE', durationMinutes: 240, estimatedCost: 0, rating: 4.9, description: 'World-class museum housing artefacts from ancient Egypt, Greece, Rome, and beyond. Free entry.', address: 'Great Russell St, London', imageUrl: 'https://images.unsplash.com/photo-1564399580075-5dfe19c205f3?w=600' },
      { name: 'Borough Market', category: 'FOOD', durationMinutes: 90, estimatedCost: 20, rating: 4.8, description: 'One of the oldest food markets in the world, packed with artisan produce and street food.', address: '8 Southwark St, London', imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600' },
      { name: 'Thames River Cruise', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 18, rating: 4.6, description: 'Relaxing river cruise past iconic landmarks including Tower Bridge and the Houses of Parliament.', address: 'Westminster Pier, London', imageUrl: 'https://images.unsplash.com/photo-1485081669829-bacb8c7bb1f3?w=600' },
      { name: 'Notting Hill & Portobello Road', category: 'SHOPPING', durationMinutes: 120, estimatedCost: 30, rating: 4.6, description: 'Explore the colourful streets and famous antique market of London\'s most charming neighbourhood.', address: 'Portobello Rd, London', imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600' },
      { name: 'West End Musical', category: 'CULTURE', durationMinutes: 180, estimatedCost: 85, rating: 4.9, description: 'See a world-class musical in London\'s legendary West End theatre district.', address: 'West End, London', imageUrl: 'https://images.unsplash.com/photo-1507924538820-ede94a04019d?w=600' },
      { name: 'National Gallery', category: 'CULTURE', durationMinutes: 180, estimatedCost: 0, rating: 4.8, description: 'Over 2300 paintings from Van Eyck to Seurat. Free entry for a world-class collection.', address: 'Trafalgar Square, London', imageUrl: 'https://images.unsplash.com/photo-1541364983171-a8ba01e95cfc?w=600' },
      { name: 'Afternoon Tea', category: 'FOOD', durationMinutes: 90, estimatedCost: 45, rating: 4.8, description: 'The quintessential British experience: sandwiches, scones, and cakes with tea.', address: 'The Ritz, 150 Piccadilly, London', imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600' },
      { name: 'Hyde Park Cycling', category: 'ADVENTURE', durationMinutes: 90, estimatedCost: 12, rating: 4.5, description: 'Rent a bike and cycle through 350 acres of royal parkland in central London.', address: 'Hyde Park, London', imageUrl: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=600' },
      { name: 'Tate Modern', category: 'CULTURE', durationMinutes: 150, estimatedCost: 0, rating: 4.7, description: 'Powerhouse of contemporary and modern art in a converted Bankside power station. Free entry.', address: 'Bankside, London', imageUrl: 'https://images.unsplash.com/photo-1549887534-1541e9326642?w=600' },
    ],
  },
  {
    name: 'Dubai',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    description: 'A city of superlatives — the world\'s tallest building, grandest malls, and most ambitious architectural feats set against desert dunes.',
    imageUrl: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?w=800',
    latitude: 25.2048,
    longitude: 55.2708,
    timezone: 'Asia/Dubai',
    activities: [
      { name: 'Burj Khalifa At the Top', category: 'SIGHTSEEING', durationMinutes: 90, estimatedCost: 40, rating: 4.8, description: 'Observation deck on the 124th floor of the world\'s tallest building.', address: '1 Sheikh Mohammed bin Rashid Blvd, Dubai', imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600' },
      { name: 'Desert Safari', category: 'ADVENTURE', durationMinutes: 360, estimatedCost: 70, rating: 4.9, description: 'Dune bashing, camel riding, sandboarding, and a Bedouin camp dinner under the stars.', address: 'Dubai Desert Conservation Reserve', imageUrl: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=600' },
      { name: 'Dubai Mall & Dubai Fountain', category: 'SHOPPING', durationMinutes: 180, estimatedCost: 0, rating: 4.7, description: 'World\'s largest mall plus the spectacular fountain show in the evening.', address: 'Downtown Dubai', imageUrl: 'https://images.unsplash.com/photo-1551632436-cbf8dd35adfa?w=600' },
      { name: 'Dubai Frame', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 14, rating: 4.6, description: 'Walk across the glass bridge connecting old and new Dubai in this giant picture frame.', address: 'Zabeel Park, Dubai', imageUrl: 'https://images.unsplash.com/photo-1513581166391-887a96ddeafd?w=600' },
      { name: 'Al Fahidi Historical Neighbourhood', category: 'CULTURE', durationMinutes: 90, estimatedCost: 0, rating: 4.6, description: 'Explore Dubai\'s oldest surviving residential neighbourhood with wind-tower architecture.', address: 'Al Fahidi, Bur Dubai', imageUrl: 'https://images.unsplash.com/photo-1536259404023-7f86fc5f9c0e?w=600' },
      { name: 'Palm Jumeirah Monorail', category: 'TRANSPORT', durationMinutes: 45, estimatedCost: 8, rating: 4.5, description: 'Scenic monorail ride along the iconic palm-shaped artificial island.', address: 'Palm Jumeirah, Dubai', imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600' },
      { name: 'Dubai Creek Abra Ride', category: 'CULTURE', durationMinutes: 30, estimatedCost: 1, rating: 4.7, description: 'Traditional wooden boat ride across the historic Dubai Creek connecting the old souks.', address: 'Dubai Creek, Deira', imageUrl: 'https://images.unsplash.com/photo-1537639622086-539cae26d66b?w=600' },
      { name: 'Jumeirah Mosque Visit', category: 'CULTURE', durationMinutes: 60, estimatedCost: 15, rating: 4.7, description: 'Beautiful white marble mosque, one of the few open to non-Muslim visitors in Dubai.', address: 'Jumeirah St, Dubai', imageUrl: 'https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=600' },
      { name: 'Sky Diving Over Palm Jumeirah', category: 'ADVENTURE', durationMinutes: 240, estimatedCost: 500, rating: 4.9, description: 'Tandem skydive at 15,000 ft with views of Palm Jumeirah and the Dubai skyline.', address: 'Skydive Dubai, Palm Jumeirah', imageUrl: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=600' },
      { name: 'Gold Souk Shopping', category: 'SHOPPING', durationMinutes: 90, estimatedCost: 50, rating: 4.6, description: 'Browse 300+ shops selling gold jewellery in the world\'s largest gold market.', address: 'Gold Souk, Deira, Dubai', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
    ],
  },
  {
    name: 'Rome',
    country: 'Italy',
    countryCode: 'IT',
    description: 'The Eternal City where every corner reveals millennia of history — ancient ruins, Renaissance art, piazzas, and the world\'s best pasta.',
    imageUrl: 'https://images.unsplash.com/photo-1525874684015-58379d421a52?w=800',
    latitude: 41.9028,
    longitude: 12.4964,
    timezone: 'Europe/Rome',
    activities: [
      { name: 'Colosseum & Roman Forum', category: 'CULTURE', durationMinutes: 240, estimatedCost: 22, rating: 4.9, description: 'Walk through the iconic amphitheatre and the heart of ancient Rome.', address: 'Piazza del Colosseo, Rome', imageUrl: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600' },
      { name: 'Vatican Museums & Sistine Chapel', category: 'CULTURE', durationMinutes: 300, estimatedCost: 20, rating: 4.9, description: 'World-class art collection culminating in Michelangelo\'s awe-inspiring Sistine Chapel ceiling.', address: 'Viale Vaticano, Vatican City', imageUrl: 'https://images.unsplash.com/photo-1565099824688-e93eb20fe622?w=600' },
      { name: 'Trevi Fountain', category: 'SIGHTSEEING', durationMinutes: 30, estimatedCost: 0, rating: 4.7, description: 'Toss a coin into the world\'s most famous Baroque fountain to ensure your return to Rome.', address: 'Piazza di Trevi, Rome', imageUrl: 'https://images.unsplash.com/photo-1580274455191-1c62238fa333?w=600' },
      { name: 'Pizza & Gelato Making Class', category: 'FOOD', durationMinutes: 180, estimatedCost: 65, rating: 4.9, description: 'Hands-on class learning to make authentic Roman pizza and traditional Italian gelato.', address: 'Trastevere, Rome', imageUrl: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600' },
      { name: 'Borghese Gallery', category: 'CULTURE', durationMinutes: 120, estimatedCost: 13, rating: 4.8, description: 'Intimate gallery housing Bernini sculptures and Caravaggio paintings in a villa park.', address: 'Piazzale Scipione Borghese, Rome', imageUrl: 'https://images.unsplash.com/photo-1566378246598-5b11a0d486cc?w=600' },
      { name: 'Trastevere Neighbourhood Walk', category: 'SIGHTSEEING', durationMinutes: 120, estimatedCost: 0, rating: 4.7, description: 'Wander through Rome\'s most charming medieval neighbourhood with ivy-covered alleyways.', address: 'Trastevere, Rome', imageUrl: 'https://images.unsplash.com/photo-1531572753322-ad063cecc140?w=600' },
      { name: 'Pantheon Visit', category: 'CULTURE', durationMinutes: 60, estimatedCost: 5, rating: 4.8, description: 'Remarkably preserved 2000-year-old temple with the world\'s largest unreinforced concrete dome.', address: 'Piazza della Rotonda, Rome', imageUrl: 'https://images.unsplash.com/photo-1526483600506-44c10aebb29b?w=600' },
      { name: 'Italian Wine Tasting', category: 'FOOD', durationMinutes: 120, estimatedCost: 50, rating: 4.8, description: 'Curated tasting of Italian wines from different regions with a sommelier.', address: 'Campo de\' Fiori, Rome', imageUrl: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=600' },
      { name: 'Catacombs of Rome', category: 'CULTURE', durationMinutes: 90, estimatedCost: 10, rating: 4.6, description: 'Guided tour through Rome\'s underground burial tunnels stretching for miles beneath the city.', address: 'Via Appia Antica, Rome', imageUrl: 'https://images.unsplash.com/photo-1527149074513-1c7f38d8e48c?w=600' },
      { name: 'Campo de\' Fiori Market', category: 'FOOD', durationMinutes: 90, estimatedCost: 15, rating: 4.6, description: 'Vibrant morning market with fresh produce, flowers, and Roman street food.', address: 'Campo de\' Fiori, Rome', imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600' },
    ],
  },
  {
    name: 'Sydney',
    country: 'Australia',
    countryCode: 'AU',
    description: 'Australia\'s harbour city dazzles with its iconic Opera House, golden beaches, vibrant food scene, and year-round sunshine.',
    imageUrl: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=800',
    latitude: -33.8688,
    longitude: 151.2093,
    timezone: 'Australia/Sydney',
    activities: [
      { name: 'Sydney Opera House Tour', category: 'CULTURE', durationMinutes: 90, estimatedCost: 40, rating: 4.8, description: 'Behind-the-scenes guided tour of the world\'s most iconic performing arts centre.', address: 'Bennelong Point, Sydney', imageUrl: 'https://images.unsplash.com/photo-1524293581917-878a6d017c71?w=600' },
      { name: 'Bondi Beach', category: 'WELLNESS', durationMinutes: 240, estimatedCost: 0, rating: 4.7, description: 'Australia\'s most famous beach for swimming, surfing, and the coastal walk to Coogee.', address: 'Bondi Beach, Sydney', imageUrl: 'https://images.unsplash.com/photo-1547212371-eb5e6a4b590c?w=600' },
      { name: 'Sydney Harbour Bridge Climb', category: 'ADVENTURE', durationMinutes: 210, estimatedCost: 250, rating: 4.9, description: 'Climb to the summit of the Harbour Bridge for 360-degree views of Sydney and the harbour.', address: 'Sydney Harbour Bridge, Sydney', imageUrl: 'https://images.unsplash.com/photo-1501701547239-d0a37ff44ec7?w=600' },
      { name: 'The Rocks Market', category: 'SHOPPING', durationMinutes: 120, estimatedCost: 30, rating: 4.5, description: 'Weekend arts, crafts, and food market in Sydney\'s historic colonial waterfront precinct.', address: 'The Rocks, Sydney', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
      { name: 'Blue Mountains Day Trip', category: 'ADVENTURE', durationMinutes: 480, estimatedCost: 45, rating: 4.8, description: 'Day trip to the spectacular Three Sisters rock formation and misty eucalyptus valleys.', address: 'Blue Mountains, New South Wales', imageUrl: 'https://images.unsplash.com/photo-1593117836f-67c7e6f2d6c2?w=600' },
      { name: 'Darling Harbour Seafood Dinner', category: 'FOOD', durationMinutes: 120, estimatedCost: 70, rating: 4.7, description: 'Fresh Australian seafood with harbour views — prawns, barramundi, and oysters.', address: 'Darling Harbour, Sydney', imageUrl: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600' },
      { name: 'Taronga Zoo', category: 'SIGHTSEEING', durationMinutes: 300, estimatedCost: 45, rating: 4.7, description: 'World-class zoo with native Australian animals and iconic harbour views.', address: 'Bradleys Head Rd, Mosman', imageUrl: 'https://images.unsplash.com/photo-1474511320723-9a56873867b5?w=600' },
      { name: 'Royal Botanic Garden', category: 'WELLNESS', durationMinutes: 90, estimatedCost: 0, rating: 4.7, description: 'Stunning 30-hectare garden at the heart of the city with harbour views and exotic plants.', address: 'Mrs Macquaries Rd, Sydney', imageUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=600' },
      { name: 'Manly Ferry & Beach', category: 'SIGHTSEEING', durationMinutes: 180, estimatedCost: 8, rating: 4.7, description: 'Take the famous ferry across the harbour to laid-back Manly Beach.', address: 'Manly Wharf, Manly, Sydney', imageUrl: 'https://images.unsplash.com/photo-1531804226584-e939c7e56f16?w=600' },
      { name: 'Australian Whisky & Spirits Bar', category: 'FOOD', durationMinutes: 90, estimatedCost: 40, rating: 4.5, description: 'Sample award-winning Australian craft spirits and whisky at a premium tasting bar.', address: 'CBD, Sydney', imageUrl: 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=600' },
    ],
  },
  {
    name: 'Bangkok',
    country: 'Thailand',
    countryCode: 'TH',
    description: 'Thailand\'s exhilarating capital pulses with ornate temples, street food paradise, vibrant markets, and a legendary nightlife.',
    imageUrl: 'https://images.unsplash.com/photo-1563492065599-3520f775eeed?w=800',
    latitude: 13.7563,
    longitude: 100.5018,
    timezone: 'Asia/Bangkok',
    activities: [
      { name: 'Grand Palace & Wat Phra Kaew', category: 'CULTURE', durationMinutes: 150, estimatedCost: 17, rating: 4.8, description: 'The stunning royal palace complex housing the sacred Emerald Buddha.', address: 'Na Phra Lan Rd, Bangkok', imageUrl: 'https://images.unsplash.com/photo-1563492065599-3520f775eeed?w=600' },
      { name: 'Chatuchak Weekend Market', category: 'SHOPPING', durationMinutes: 240, estimatedCost: 40, rating: 4.7, description: 'The world\'s largest weekend market with 15,000 stalls selling everything imaginable.', address: 'Chatuchak, Bangkok', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
      { name: 'Thai Cooking Class', category: 'FOOD', durationMinutes: 240, estimatedCost: 35, rating: 4.9, description: 'Market visit and hands-on class learning to cook classic Thai dishes like pad thai and curries.', address: 'Silom, Bangkok', imageUrl: 'https://images.unsplash.com/photo-1527515545081-5db817172677?w=600' },
      { name: 'Chao Phraya River Cruise', category: 'SIGHTSEEING', durationMinutes: 120, estimatedCost: 20, rating: 4.6, description: 'Evening dinner cruise along Bangkok\'s iconic river past illuminated temples and skyline.', address: 'Chao Phraya River, Bangkok', imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600' },
      { name: 'Wat Pho & Thai Massage', category: 'WELLNESS', durationMinutes: 150, estimatedCost: 10, rating: 4.8, description: 'Visit the Temple of the Reclining Buddha then receive a traditional Thai massage on-site.', address: '2 Sanam Chai Rd, Bangkok', imageUrl: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=600' },
      { name: 'Khao San Road Nightlife', category: 'FOOD', durationMinutes: 180, estimatedCost: 30, rating: 4.4, description: 'Experience Bangkok\'s legendary backpacker street with street food, bars, and live music.', address: 'Khao San Road, Bangkok', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600' },
      { name: 'Tuk Tuk City Tour', category: 'TRANSPORT', durationMinutes: 120, estimatedCost: 25, rating: 4.6, description: 'Iconic open-air tuk tuk tour through Bangkok\'s streets, temples, and local neighbourhoods.', address: 'Bangkok City Centre', imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600' },
      { name: 'Jim Thompson House', category: 'CULTURE', durationMinutes: 90, estimatedCost: 6, rating: 4.6, description: 'Fascinating museum of Thai silk and art in the legendary American businessman\'s house.', address: '6 Soi Kasem San 2, Bangkok', imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600' },
      { name: 'Floating Market Day Trip', category: 'SIGHTSEEING', durationMinutes: 360, estimatedCost: 30, rating: 4.7, description: 'Day trip to the famous Damnoen Saduak floating market for fresh produce and local crafts.', address: 'Damnoen Saduak, Ratchaburi', imageUrl: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600' },
      { name: 'Rooftop Bar at Sunset', category: 'FOOD', durationMinutes: 120, estimatedCost: 40, rating: 4.7, description: 'Cocktails at one of Bangkok\'s spectacular rooftop bars with panoramic city views at dusk.', address: 'Silom/Sathorn, Bangkok', imageUrl: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600' },
    ],
  },
]

// Add more cities to reach 20 total
const extraCities = [
  {
    name: 'Amsterdam',
    country: 'Netherlands',
    countryCode: 'NL',
    description: 'A city of canals, cycling culture, world-class museums, and the most progressive attitudes in Europe.',
    imageUrl: 'https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?w=800',
    latitude: 52.3676,
    longitude: 4.9041,
    timezone: 'Europe/Amsterdam',
    activities: [
      { name: 'Rijksmuseum', category: 'CULTURE', durationMinutes: 180, estimatedCost: 22, rating: 4.9, description: 'Netherlands\' premier museum housing Rembrandt and Vermeer masterpieces.', address: 'Museumstraat 1, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1524293581917-878a6d017c71?w=600' },
      { name: 'Anne Frank House', category: 'CULTURE', durationMinutes: 90, estimatedCost: 16, rating: 4.8, description: 'Moving museum in the house where Anne Frank wrote her famous diary.', address: 'Westermarkt 20, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1558272096-c6bbe6a33bde?w=600' },
      { name: 'Canal Boat Tour', category: 'SIGHTSEEING', durationMinutes: 75, estimatedCost: 17, rating: 4.7, description: 'See Amsterdam from the water on a guided canal cruise through the historic ring canals.', address: 'Rokin Canal, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?w=600' },
      { name: 'Vondelpark Cycling', category: 'ADVENTURE', durationMinutes: 90, estimatedCost: 12, rating: 4.6, description: 'Rent a Dutch bike and cycle through Amsterdam\'s beloved urban park.', address: 'Vondelpark, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=600' },
      { name: 'Keukenhof Tulip Fields', category: 'SIGHTSEEING', durationMinutes: 240, estimatedCost: 19, rating: 4.9, description: 'World\'s largest flower garden with 7 million tulips in bloom (spring only).', address: 'Stationsweg 166A, Lisse', imageUrl: 'https://images.unsplash.com/photo-1490750967868-88df5691cc33?w=600' },
      { name: 'Heineken Experience', category: 'CULTURE', durationMinutes: 90, estimatedCost: 21, rating: 4.5, description: 'Interactive tour of the historic Heineken brewery with tastings.', address: 'Stadhouderskade 78, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600' },
      { name: 'Dutch Cheese & Jenever Tasting', category: 'FOOD', durationMinutes: 90, estimatedCost: 30, rating: 4.7, description: 'Sample artisan Dutch cheeses paired with traditional Dutch gin (jenever).', address: 'Jordaan, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600' },
      { name: 'Van Gogh Museum', category: 'CULTURE', durationMinutes: 150, estimatedCost: 22, rating: 4.8, description: 'World\'s largest collection of Van Gogh paintings in a purpose-built museum.', address: 'Museumplein 6, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1527942238816-5e01b3d22dc5?w=600' },
      { name: 'Albert Cuyp Market', category: 'SHOPPING', durationMinutes: 90, estimatedCost: 20, rating: 4.6, description: 'The largest and most famous street market in the Netherlands, open 6 days a week.', address: 'Albert Cuypstraat, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
      { name: 'Sunset at Westerkerk', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 8, rating: 4.7, description: 'Climb Amsterdam\'s tallest church tower for a 360-degree view of the city.', address: 'Prinsengracht 281, Amsterdam', imageUrl: 'https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?w=600' },
    ],
  },
  {
    name: 'Singapore',
    country: 'Singapore',
    countryCode: 'SG',
    description: 'Asia\'s gleaming city-state where futuristic supertrees, world-class cuisine, and multicultural streets coexist in perfect harmony.',
    imageUrl: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800',
    latitude: 1.3521,
    longitude: 103.8198,
    timezone: 'Asia/Singapore',
    activities: [
      { name: 'Gardens by the Bay', category: 'SIGHTSEEING', durationMinutes: 180, estimatedCost: 28, rating: 4.8, description: 'Futuristic garden with giant Supertrees, Cloud Forest, and Flower Dome.', address: '18 Marina Gardens Dr, Singapore', imageUrl: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=600' },
      { name: 'Hawker Centre Food Tour', category: 'FOOD', durationMinutes: 120, estimatedCost: 20, rating: 4.9, description: 'Guided tour of Singapore\'s legendary hawker stalls trying Hainanese chicken rice, laksa, and more.', address: 'Maxwell Food Centre, Singapore', imageUrl: 'https://images.unsplash.com/photo-1567529692333-de9fd6772897?w=600' },
      { name: 'Marina Bay Sands SkyPark', category: 'SIGHTSEEING', durationMinutes: 90, estimatedCost: 26, rating: 4.8, description: 'Observation deck with a stunning infinity pool on the world\'s most iconic hotel.', address: '10 Bayfront Ave, Singapore', imageUrl: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=600' },
      { name: 'Little India & Chinatown', category: 'CULTURE', durationMinutes: 150, estimatedCost: 10, rating: 4.6, description: 'Explore Singapore\'s vibrant multicultural neighbourhoods with temples, markets, and food.', address: 'Little India, Singapore', imageUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600' },
      { name: 'Singapore Zoo Night Safari', category: 'ADVENTURE', durationMinutes: 180, estimatedCost: 47, rating: 4.8, description: 'World\'s first nocturnal zoo where animals roam freely in natural habitats.', address: '80 Mandai Lake Rd, Singapore', imageUrl: 'https://images.unsplash.com/photo-1474511320723-9a56873867b5?w=600' },
      { name: 'Sentosa Island Beach', category: 'WELLNESS', durationMinutes: 240, estimatedCost: 15, rating: 4.5, description: 'Singapore\'s resort island with beaches, Universal Studios, and cable car rides.', address: 'Sentosa Island, Singapore', imageUrl: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=600' },
      { name: 'Orchard Road Shopping', category: 'SHOPPING', durationMinutes: 180, estimatedCost: 100, rating: 4.5, description: 'Singapore\'s premier luxury shopping boulevard with over 20 malls and 5km of shops.', address: 'Orchard Rd, Singapore', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
      { name: 'Peranakan Museum', category: 'CULTURE', durationMinutes: 90, estimatedCost: 10, rating: 4.7, description: 'Fascinating museum dedicated to the unique Peranakan culture and heritage.', address: '39 Armenian St, Singapore', imageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=600' },
      { name: 'Singapore Sling at Raffles', category: 'FOOD', durationMinutes: 60, estimatedCost: 37, rating: 4.7, description: 'Sip the original Singapore Sling cocktail at the iconic Long Bar of Raffles Hotel.', address: '1 Beach Rd, Singapore', imageUrl: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600' },
      { name: 'MacRitchie Reservoir Treetop Walk', category: 'ADVENTURE', durationMinutes: 180, estimatedCost: 0, rating: 4.6, description: 'Suspension bridge walk through the rainforest canopy with wildlife spotting.', address: 'MacRitchie Reservoir, Singapore', imageUrl: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600' },
    ],
  },
  {
    name: 'Cairo',
    country: 'Egypt',
    countryCode: 'EG',
    description: 'The city of a thousand minarets, gateway to the ancient world — home to the Great Pyramids, the Sphinx, and 5000 years of civilisation.',
    imageUrl: 'https://images.unsplash.com/photo-1539650116574-75c0c6d45d49?w=800',
    latitude: 30.0444,
    longitude: 31.2357,
    timezone: 'Africa/Cairo',
    activities: [
      { name: 'Great Pyramids of Giza', category: 'SIGHTSEEING', durationMinutes: 240, estimatedCost: 20, rating: 4.9, description: 'Stand before one of the Seven Wonders of the Ancient World and enter the burial chambers.', address: 'Al Haram, Giza Governorate', imageUrl: 'https://images.unsplash.com/photo-1539650116574-75c0c6d45d49?w=600' },
      { name: 'Egyptian Museum', category: 'CULTURE', durationMinutes: 300, estimatedCost: 15, rating: 4.8, description: 'Home to the world\'s largest collection of ancient Egyptian artefacts including Tutankhamun\'s treasures.', address: 'Tahrir Square, Cairo', imageUrl: 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=600' },
      { name: 'Cairo Camel Ride at Pyramids', category: 'ADVENTURE', durationMinutes: 60, estimatedCost: 25, rating: 4.5, description: 'Ride a camel around the Great Pyramids for a classic desert photograph.', address: 'Giza Plateau, Cairo', imageUrl: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=600' },
      { name: 'Khan el-Khalili Bazaar', category: 'SHOPPING', durationMinutes: 150, estimatedCost: 30, rating: 4.7, description: 'Cairo\'s famous medieval bazaar filled with spices, jewellery, antiques, and souvenirs.', address: 'El-Muizz St, Cairo', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
      { name: 'Nile River Felucca Cruise', category: 'SIGHTSEEING', durationMinutes: 90, estimatedCost: 15, rating: 4.6, description: 'Sail on a traditional wooden felucca boat along the great Nile at sunset.', address: 'Nile Corniche, Cairo', imageUrl: 'https://images.unsplash.com/photo-1499856871958-5b9357976b82?w=600' },
      { name: 'Coptic Cairo Tour', category: 'CULTURE', durationMinutes: 120, estimatedCost: 5, rating: 4.6, description: 'Explore ancient Coptic churches, the Hanging Church, and Cairo\'s oldest synagogue.', address: 'Coptic Cairo, Old Cairo', imageUrl: 'https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=600' },
      { name: 'Egyptian Cooking Class', category: 'FOOD', durationMinutes: 180, estimatedCost: 40, rating: 4.8, description: 'Learn to make authentic Egyptian dishes like koshari, ful medames, and baklava.', address: 'Zamalek, Cairo', imageUrl: 'https://images.unsplash.com/photo-1527515545081-5db817172677?w=600' },
      { name: 'Citadel of Saladin', category: 'CULTURE', durationMinutes: 120, estimatedCost: 10, rating: 4.7, description: 'Medieval Islamic fortification with stunning mosque and panoramic views of Cairo.', address: 'Salah Salem St, Cairo', imageUrl: 'https://images.unsplash.com/photo-1526483600506-44c10aebb29b?w=600' },
      { name: 'Sound and Light Show at Pyramids', category: 'CULTURE', durationMinutes: 75, estimatedCost: 12, rating: 4.5, description: 'Dramatic evening show projecting light and narrating the history of the ancient Egyptians.', address: 'Giza Plateau, Cairo', imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600' },
      { name: 'Street Food Tour in Downtown Cairo', category: 'FOOD', durationMinutes: 150, estimatedCost: 20, rating: 4.7, description: 'Guided walking tour sampling falafel, koshary, shwarma, and freshly-squeezed juices.', address: 'Downtown Cairo', imageUrl: 'https://images.unsplash.com/photo-1567529692333-de9fd6772897?w=600' },
    ],
  },
  {
    name: 'Mumbai',
    country: 'India',
    countryCode: 'IN',
    description: 'India\'s financial capital and Bollywood heartland — a city of colonial grandeur, street food, vibrant markets, and irrepressible energy.',
    imageUrl: 'https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?w=800',
    latitude: 19.0760,
    longitude: 72.8777,
    timezone: 'Asia/Kolkata',
    activities: [
      { name: 'Gateway of India', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 0, rating: 4.7, description: 'Iconic basalt arch built to commemorate King George V\'s visit — Mumbai\'s defining landmark.', address: 'Apollo Bandar, Colaba, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?w=600' },
      { name: 'Dharavi Slum Tour', category: 'CULTURE', durationMinutes: 180, estimatedCost: 20, rating: 4.7, description: 'Eye-opening guided tour of Asia\'s largest slum revealing its thriving informal economy.', address: 'Dharavi, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1571927678566-37d1cb97f2ca?w=600' },
      { name: 'Colaba Causeway Market', category: 'SHOPPING', durationMinutes: 120, estimatedCost: 30, rating: 4.5, description: 'Bustling street market for antiques, handicrafts, clothing, and street food.', address: 'Colaba Causeway, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
      { name: 'Elephanta Island Caves', category: 'CULTURE', durationMinutes: 240, estimatedCost: 15, rating: 4.6, description: 'UNESCO-listed cave temples with ancient rock-cut sculptures dedicated to Lord Shiva.', address: 'Elephanta Island, Mumbai Harbour', imageUrl: 'https://images.unsplash.com/photo-1564078516393-cf04bd966897?w=600' },
      { name: 'Street Food Tour of Chowpatty', category: 'FOOD', durationMinutes: 120, estimatedCost: 15, rating: 4.8, description: 'Sample Mumbai\'s legendary street food: pav bhaji, vada pav, bhel puri, and kulfi.', address: 'Chowpatty Beach, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1567529692333-de9fd6772897?w=600' },
      { name: 'Bollywood Studio Tour', category: 'CULTURE', durationMinutes: 240, estimatedCost: 25, rating: 4.5, description: 'Behind-the-scenes tour of Film City, where dozens of Bollywood movies are filmed simultaneously.', address: 'Film City, Goregaon, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1590736969596-9f8c77bdb5da?w=600' },
      { name: 'Marine Drive Sunset Walk', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 0, rating: 4.6, description: 'Stroll along Mumbai\'s famous "Queen\'s Necklace" promenade at sunset.', address: 'Marine Drive, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1581349485608-9469926a8e5e?w=600' },
      { name: 'Dhobi Ghat (Mumbai Laundry)', category: 'SIGHTSEEING', durationMinutes: 60, estimatedCost: 0, rating: 4.3, description: 'The world\'s largest outdoor laundry — a fascinating open-air sight of workers cleaning Mumbai\'s laundry.', address: 'Mahalaxmi, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1571927678566-37d1cb97f2ca?w=600' },
      { name: 'Juhu Beach at Sunrise', category: 'WELLNESS', durationMinutes: 90, estimatedCost: 0, rating: 4.4, description: 'Early morning walk on Mumbai\'s most popular beach, popular with locals for yoga and cricket.', address: 'Juhu Beach, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=600' },
      { name: 'Leopold Café Dining', category: 'FOOD', durationMinutes: 90, estimatedCost: 20, rating: 4.5, description: 'Iconic Mumbai institution since 1871, famous for its multicultural clientele and hearty food.', address: 'Colaba Causeway, Mumbai', imageUrl: 'https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=600' },
    ],
  },
  {
    name: 'Buenos Aires',
    country: 'Argentina',
    countryCode: 'AR',
    description: 'The Paris of South America — a city of tango, passionate football, stunning architecture, world-class steak, and an infectious joie de vivre.',
    imageUrl: 'https://images.unsplash.com/photo-1583482183020-c5f5f1e00b1b?w=800',
    latitude: -34.6037,
    longitude: -58.3816,
    timezone: 'America/Argentina/Buenos_Aires',
    activities: [
      { name: 'La Boca Neighbourhood & Caminito', category: 'CULTURE', durationMinutes: 120, estimatedCost: 0, rating: 4.7, description: 'Colourful waterfront street-museum lined with painted houses and tango performers.', address: 'Caminito, La Boca, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1583482183020-c5f5f1e00b1b?w=600' },
      { name: 'Argentine Steak Dinner', category: 'FOOD', durationMinutes: 150, estimatedCost: 40, rating: 4.9, description: 'A sizzling asado-style steak dinner with Malbec wine at a legendary Buenos Aires parrilla.', address: 'Palermo, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1558030006-450675393462?w=600' },
      { name: 'Tango Show & Lesson', category: 'CULTURE', durationMinutes: 180, estimatedCost: 60, rating: 4.9, description: 'Evening tango lesson followed by a passionate live milonga show with dinner.', address: 'San Telmo, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1518623001395-125242310d0c?w=600' },
      { name: 'Recoleta Cemetery', category: 'CULTURE', durationMinutes: 90, estimatedCost: 0, rating: 4.7, description: 'Extraordinary necropolis of ornate mausoleums housing Argentina\'s most illustrious figures including Evita Perón.', address: 'Junín 1760, Recoleta, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1527149074513-1c7f38d8e48c?w=600' },
      { name: 'San Telmo Sunday Market', category: 'SHOPPING', durationMinutes: 150, estimatedCost: 20, rating: 4.6, description: 'Antique and street food market in Buenos Aires\'s most bohemian neighbourhood.', address: 'Plaza Dorrego, San Telmo, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600' },
      { name: 'Tigre Delta Boat Tour', category: 'ADVENTURE', durationMinutes: 360, estimatedCost: 25, rating: 4.7, description: 'Day trip by train and boat through the lush Paraná Delta waterways north of Buenos Aires.', address: 'Tigre, Buenos Aires Province', imageUrl: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600' },
      { name: 'MALBA Modern Art Museum', category: 'CULTURE', durationMinutes: 120, estimatedCost: 10, rating: 4.7, description: 'World-class collection of Latin American modern art in Palermo\'s museum of modern art.', address: 'Av. Figueroa Alcorta 3415, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1587483166702-bf9aa66bd791?w=600' },
      { name: 'Palermo Parks Cycling', category: 'WELLNESS', durationMinutes: 120, estimatedCost: 8, rating: 4.6, description: 'Cycle through Palermo\'s extensive network of parks, lakes, and rose gardens.', address: 'Parque Palermo, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=600' },
      { name: 'Wine & Empanada Cooking', category: 'FOOD', durationMinutes: 180, estimatedCost: 45, rating: 4.8, description: 'Make traditional Argentine empanadas and taste Malbec wines from Mendoza.', address: 'Palermo Soho, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1527515545081-5db817172677?w=600' },
      { name: 'Teatro Colón Opera', category: 'CULTURE', durationMinutes: 180, estimatedCost: 80, rating: 4.9, description: 'Attend a performance at one of the world\'s top five opera houses, built in 1908.', address: 'Cerrito 628, Buenos Aires', imageUrl: 'https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?w=600' },
    ],
  },
]

const allCities = [...cities, ...extraCities]

async function main() {
  console.log('🌍 Starting seed...')

  // Clear existing seed data
  await prisma.itineraryItem.deleteMany()
  await prisma.itineraryDay.deleteMany()
  await prisma.budgetItem.deleteMany()
  await prisma.tripShare.deleteMany()
  await prisma.trip.deleteMany()
  await prisma.activity.deleteMany()
  await prisma.city.deleteMany()

  console.log(`📍 Seeding ${allCities.length} cities...`)

  for (const cityData of allCities) {
    const { activities: cityActivities, ...cityFields } = cityData

    const city = await prisma.city.create({
      data: cityFields,
    })

    await prisma.activity.createMany({
      data: cityActivities.map((a) => ({
        cityId: city.id,
        name: a.name,
        category: a.category,
        durationMinutes: a.durationMinutes,
        estimatedCost: a.estimatedCost,
        currency: 'USD',
        rating: a.rating,
        description: a.description,
        address: a.address,
        imageUrl: a.imageUrl,
      })),
    })

    console.log(`  ✅ ${city.name} (${cityActivities.length} activities)`)
  }

  const cityCount = await prisma.city.count()
  const activityCount = await prisma.activity.count()

  console.log(`\n✨ Seed complete!`)
  console.log(`   Cities:     ${cityCount}`)
  console.log(`   Activities: ${activityCount}`)
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
