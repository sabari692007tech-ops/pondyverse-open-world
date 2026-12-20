import type { LandmarkDef, RoadSegment, ShopItem, Vec2, VehicleSpec, VehicleType } from './types';

// Exact supplied Pondicherry starting anchor coordinates
export const ANCHOR_LAT = 11.94164694578413;
export const ANCHOR_LNG = 79.8083150219687;

export const STREET_VIEW_URL =
  'https://www.google.com/maps/@11.94164694578413,79.8083150219687,3a,75y,146.39h,72.04t/data=!3m4!1e1!3m2!1skV94SCkHN2Lw6kq9d_UgHQ!2e0';

// 1 world unit ≈ 1 meter (playable city core compressed realistically so all districts feel rich & drivable)
export const WORLD_HALF_SIZE = 440;
export const COASTLINE_X = 205; // East of X=205 is the Bay of Bengal (except Paradise Beach sandbar south-east)

export function worldToLatLng(x: number, z: number): { lat: number; lng: number } {
  // Compress mapping so our 880m world spans real Pondicherry landmarks (~3.2km)
  const scale = 3.2;
  const dLat = (-z * scale) / 111320;
  const dLng = (x * scale) / (111320 * Math.cos((ANCHOR_LAT * Math.PI) / 180));
  return {
    lat: ANCHOR_LAT + dLat,
    lng: ANCHOR_LNG + dLng,
  };
}

export function isWaterAt(x: number, z: number): boolean {
  // Paradise Beach sandbar jutting out in the south-east (Chunnambar lagoon area)
  const dxBar = x - 210;
  const dzBar = z - 255;
  if (dxBar * dxBar + (dzBar * 0.58) * (dzBar * 0.58) < 52 * 52 && x < 262) {
    return false;
  }
  // Curved natural Bay of Bengal coastline
  const coastCurve = COASTLINE_X + Math.sin(z * 0.008) * 14 + (z > 180 ? (z - 180) * 0.08 : 0);
  // Chunnambar estuary channel separating main coast and Paradise Beach
  if (z > 196 && z < 214 && x > 145 && x < 245) return true;
  return x > coastCurve;
}

export function getDistrictAt(x: number, z: number): { en: string; ta: string } {
  if (isWaterAt(x, z)) return { en: 'Bay of Bengal', ta: 'வங்காள விரிகுடா' };
  if (z > 205 && x > 145) return { en: 'Paradise Beach', ta: 'பாரடைஸ் கடற்கரை' };
  if (x > 168 && z >= -230 && z <= 205) return { en: 'Rock Beach / Promenade', ta: 'பாறை கடற்கரை' };
  if (z < -180 && x < -70) return { en: 'Auroville Sanctuary', ta: 'ஆரோவில்' };
  if (x >= 18 && x <= 170 && z >= -185 && z <= 185) {
    if (Math.abs(x - 105) < 36 && Math.abs(z) < 42) {
      return { en: 'Bharathi Park', ta: 'பாரதி பூங்கா' };
    }
    return { en: 'White Town (French Quarter)', ta: 'வெள்ளை நகரம்' };
  }
  if (x >= -105 && x < 18 && z >= -220 && z <= 210) {
    if (x > -42) return { en: 'Mission Street', ta: 'மிஷன் தெரு' };
    return { en: 'MG Road', ta: 'எம்.ஜி சாலை' };
  }
  if (z > 155 && x >= -120 && x <= 145) return { en: 'Railway Station District', ta: 'ரயில் நிலையம்' };
  if (x < -105 && z >= 20 && z <= 205) return { en: 'Pondicherry Bus Stand', ta: 'பேருந்து நிலையம்' };
  if (x < -105 && z >= -180 && z < 20) return { en: 'Anna Salai & Markets', ta: 'அண்ணா சாலை' };
  if (z < -220) return { en: 'Coastal Highway (ECR)', ta: 'கிழக்கு கடற்கரை சாலை' };
  return { en: 'Residential Pondy', ta: 'புதுச்சேரி நகரம்' };
}

export const ROADS: RoadSegment[] = [
  // North-South Arteries (real Pondicherry parallel grid)
  { id: 'goubert', name: 'Goubert Ave (Beach Road)', nameTa: 'குபேர் சாலை', x1: 168, z1: -340, x2: 168, z2: 200, width: 16, orientation: 'v', isPromenade: true },
  { id: 'dumas', name: 'Rue Dumas', nameTa: 'டுமாஸ் தெரு', x1: 132, z1: -220, x2: 132, z2: 190, width: 11, orientation: 'v' },
  { id: 'romain', name: 'Rue Romain Rolland', nameTa: 'ரோமைன் ரோலண்ட் தெரு', x1: 72, z1: -220, x2: 72, z2: 190, width: 11, orientation: 'v' },
  { id: 'canal', name: 'Grand Canal Blvd', nameTa: 'கால்வாய் சாலை', x1: 18, z1: -340, x2: 18, z2: 280, width: 14, orientation: 'v', hasMedian: true },
  { id: 'mission', name: 'Mission Street', nameTa: 'மிஷன் தெரு', x1: -28, z1: -280, x2: -28, z2: 250, width: 12, orientation: 'v' },
  { id: 'mgroad', name: 'MG Road', nameTa: 'எம்.ஜி சாலை', x1: -86, z1: -340, x2: -86, z2: 280, width: 15, orientation: 'v', hasMedian: true },
  { id: 'annasalai', name: 'Anna Salai / Maraimalai', nameTa: 'அண்ணா சாலை', x1: -176, z1: -340, x2: -176, z2: 250, width: 14, orientation: 'v', hasMedian: true },
  { id: 'ecr', name: 'Coastal Highway (ECR)', nameTa: 'கிழக்கு கடற்கரை சாலை', x1: -280, z1: -360, x2: -280, z2: 310, width: 16, orientation: 'v', isCoastalHighway: true },

  // East-West Cross Streets
  { id: 'north_ecr', name: 'Auroville Coastal Link', nameTa: 'ஆரோவில் இணைப்புச் சாலை', x1: -280, z1: -270, x2: 168, z2: -270, width: 15, orientation: 'h', isCoastalHighway: true },
  { id: 'svpatel', name: 'SV Patel Salai', nameTa: 'எஸ்.வி படேல் சாலை', x1: -280, z1: -180, x2: 168, z2: -180, width: 13, orientation: 'h' },
  { id: 'manakula', name: 'Manakula Vinayagar St', nameTa: 'மணக்குள விநாயகர் தெரு', x1: -176, z1: -102, x2: 168, z2: -102, width: 11, orientation: 'h' },
  { id: 'suffren', name: 'Rue Suffren', nameTa: 'சஃப்ரென் தெரு', x1: -280, z1: -36, x2: 168, z2: -36, width: 12, orientation: 'h' },
  { id: 'bussy', name: 'Bussy Street', nameTa: 'புஸ்ஸி தெரு', x1: -280, z1: 48, x2: 168, z2: 48, width: 13, orientation: 'h', hasMedian: true },
  { id: 'lbs', name: 'Lal Bahadur Shastri St', nameTa: 'லால் பகதூர் சாஸ்திரி தெரு', x1: -280, z1: 126, x2: 168, z2: 126, width: 12, orientation: 'h' },
  { id: 'station_rd', name: 'Railway & Harbour Road', nameTa: 'ரயில் நிலையச் சாலை', x1: -280, z1: 192, x2: 168, z2: 192, width: 14, orientation: 'h' },
  { id: 'chunnambar', name: 'Chunnambar Boat Road', nameTa: 'சுண்ணாம்பாறு சாலை', x1: -280, z1: 272, x2: 185, z2: 272, width: 14, orientation: 'h', isCoastalHighway: true },
];

const CAFE_MENU: ShopItem[] = [
  { id: 'filter_coffee', name: 'Madras Filter Coffee', nameTa: 'பில்டர் காபி', price: 45, heal: 25, xpBoost: 15, description: 'Hot brass-tumbler degree coffee from White Town.', category: 'drink' },
  { id: 'masala_dosa', name: 'Crispy Masala Dosa', nameTa: 'மசாலா தோசை', price: 110, heal: 50, xpBoost: 25, description: 'Golden dosa with coconut chutney & sambar.', category: 'food' },
  { id: 'croissant', name: 'Pondy Butter Croissant', nameTa: 'பிரெஞ்சு குரோசான்ட்', price: 95, heal: 40, xpBoost: 20, description: 'Flaky French-quarter morning pastry.', category: 'food' },
  { id: 'kothu_parotta', name: 'Spicy Kothu Parotta', nameTa: 'கொத்து பரோட்டா', price: 160, heal: 85, xpBoost: 45, description: 'Street-style sizzling parotta — full energy!', category: 'food' },
];

const MARKET_MENU: ShopItem[] = [
  { id: 'tender_coconut', name: 'Tender Coconut', nameTa: 'இளநீர்', price: 40, heal: 30, xpBoost: 15, description: 'Fresh coastal elaneer from Rock Beach vendor.', category: 'drink' },
  { id: 'pondicherry_hat', name: 'Coastal Sun Hat', nameTa: 'கடற்கரை தொப்பி', price: 250, heal: 10, xpBoost: 60, description: 'Breathable linen sun hat for beach rides.', category: 'accessory' },
  { id: 'camera_lens', name: 'Pro 35mm Lens', nameTa: 'புகைப்பட லென்ஸ்', price: 650, heal: 0, xpBoost: 140, description: 'Boosts photo discovery XP bonuses.', category: 'gear' },
  { id: 'repair_kit', name: 'Quick Repair Kit', nameTa: 'வாகன பழுது கருவி', price: 320, heal: 100, xpBoost: 40, description: 'Full tune-up for your health & ride.', category: 'gear' },
];

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'rock_beach',
    name: 'Rock Beach',
    nameTa: 'பாறை கடற்கரை',
    district: 'Rock Beach / Promenade',
    x: 184,
    z: 8,
    lat: 11.9338,
    lng: 79.8359,
    category: 'beach',
    description: 'Iconic basalt boulder shoreline along the Bay of Bengal at sunrise.',
    descriptionTa: 'வங்காள விரிகுடா ஓரத்தில் அமைந்த அழகிய பாறை கடற்கரை.',
    fastTravel: true,
  },
  {
    id: 'gandhi_statue',
    name: 'Gandhi Statue Pavilion',
    nameTa: 'காந்தி சிலை',
    district: 'Rock Beach / Promenade',
    x: 184,
    z: -48,
    lat: 11.9349,
    lng: 79.8362,
    category: 'heritage',
    description: 'Four-meter bronze landmark flanked by eight carved granite pillars.',
    descriptionTa: 'எட்டு கருங்கல் தூண்களுடன் கூடிய புதுச்சேரியின் அடையாளம்.',
    fastTravel: true,
  },
  {
    id: 'promenade_beach',
    name: 'Promenade Beach',
    nameTa: 'புரோமனேட் கடற்கரை',
    district: 'Rock Beach / Promenade',
    x: 184,
    z: -128,
    lat: 11.9391,
    lng: 79.8367,
    category: 'beach',
    description: 'Breezy vehicle-free evening boardwalk lined with heritage lamps.',
    descriptionTa: 'மாலை நேரத்தில் நடக்க ஏற்ற கடற்கரை நடைபாதை.',
    fastTravel: true,
  },
  {
    id: 'lighthouse',
    name: 'Pondicherry Lighthouse',
    nameTa: 'கலங்கரை விளக்கம்',
    district: 'White Town (French Quarter)',
    x: 148,
    z: 86,
    lat: 11.9268,
    lng: 79.8336,
    category: 'heritage',
    description: 'Classic red-and-white coastal beacon watching over Harbour Road.',
    descriptionTa: 'கடற்பரப்பை ஒளிரச் செய்யும் வரலாற்று கலங்கரை விளக்கம்.',
    fastTravel: true,
  },
  {
    id: 'bharathi_park',
    name: 'Bharathi Park & Aayi Mandapam',
    nameTa: 'பாரதி பூங்கா & ஆயி மண்டபம்',
    district: 'Bharathi Park',
    x: 102,
    z: 6,
    lat: 11.9344,
    lng: 79.8338,
    category: 'park',
    description: 'White neoclassical monument centered in Pondicherry’s shaded botanical square.',
    descriptionTa: 'நகரின் மையத்தில் அமைந்த பசுமை பூங்காவும் வெள்ளை மண்டபமும்.',
    fastTravel: true,
    enterable: true,
    interiorTip: 'Walk through the arched colonnade to restore stamina and enjoy the breeze.',
  },
  {
    id: 'white_town_cafe',
    name: 'Coromandel Heritage Café',
    nameTa: 'கோரமண்டல் கஃபே',
    district: 'White Town (French Quarter)',
    x: 114,
    z: -74,
    lat: 11.9372,
    lng: 79.8331,
    category: 'cafe',
    description: 'Bougainvillea-draped mustard villa serving filter coffee and croissants.',
    descriptionTa: 'பிரெஞ்சு காலனித்துவ பாணி உணவகம் & காபி கடை.',
    fastTravel: true,
    enterable: true,
    shopItems: CAFE_MENU,
  },
  {
    id: 'manakula_temple',
    name: 'Manakula Vinayagar Temple',
    nameTa: 'மணக்குள விநாயகர் கோயில்',
    district: 'Mission Street',
    x: 42,
    z: -120,
    lat: 11.9377,
    lng: 79.8312,
    category: 'temple',
    description: 'Revered temple with a vibrant multicolored Dravidian gopuram tower.',
    descriptionTa: 'வண்ணமயமான கோபுரத்துடன் கூடிய புகழ்பெற்ற விநாயகர் கோயில்.',
    fastTravel: true,
  },
  {
    id: 'sacred_heart',
    name: 'Sacred Heart Basilica',
    nameTa: 'இருதய ஆண்டவர் தேவாலயம்',
    district: 'Railway Station District',
    x: -48,
    z: 158,
    lat: 11.9234,
    lng: 79.8291,
    category: 'church',
    description: 'Grand red-and-white neo-Gothic basilica with twin bell spires.',
    descriptionTa: 'இரட்டை கோபுரங்கள் கொண்ட அழகிய தேவாலயம்.',
    fastTravel: true,
  },
  {
    id: 'mission_market',
    name: 'Mission Street Bazaar',
    nameTa: 'மிஷன் தெரு சந்தை',
    district: 'Mission Street',
    x: -54,
    z: -48,
    lat: 11.9355,
    lng: 79.8241,
    category: 'market',
    description: 'Bustling shopping arcade with spices, textiles, Tamil signboards & coconuts.',
    descriptionTa: 'மக்கள் நிறைந்த வண்ணமயமான வியாபார சந்தை.',
    fastTravel: true,
    shopItems: MARKET_MENU,
  },
  {
    id: 'mg_road_plaza',
    name: 'MG Road Clock Plaza',
    nameTa: 'எம்.ஜி சாலை சதுக்கம்',
    district: 'MG Road',
    x: -86,
    z: 82,
    lat: 11.9310,
    lng: 79.8211,
    category: 'market',
    description: 'Central commercial intersection packed with autos, cafés & street food.',
    descriptionTa: 'ஆட்டோக்களும் கடைகளும் நிறைந்த முக்கிய வணிக வீதி.',
    shopItems: CAFE_MENU,
  },
  {
    id: 'bus_stand',
    name: 'Pondicherry Bus Stand',
    nameTa: 'புதுச்சேரி பேருந்து நிலையம்',
    district: 'Pondicherry Bus Stand',
    x: -214,
    z: 102,
    lat: 11.9296,
    lng: 79.8142,
    category: 'transit',
    description: 'Regional transit hub filled with PRTC city buses and interstate coaches.',
    descriptionTa: 'அரசு மற்றும் தனியார் பேருந்துகள் புறப்படும் மையம்.',
    fastTravel: true,
  },
  {
    id: 'railway_station',
    name: 'Puducherry Railway Station',
    nameTa: 'புதுச்சேரி ரயில் நிலையம்',
    district: 'Railway Station District',
    x: 42,
    z: 214,
    lat: 11.9201,
    lng: 79.8278,
    category: 'transit',
    description: 'Heritage terminal featuring colonial clock frontage and parked express coaches.',
    descriptionTa: 'வரலாற்று சிறப்புமிக்க ரயில் நிலையம்.',
    fastTravel: true,
  },
  {
    id: 'auroville',
    name: 'Auroville Matrimandir',
    nameTa: 'ஆரோவில் மாத்ரிமந்திர்',
    district: 'Auroville Sanctuary',
    x: -206,
    z: -245,
    lat: 12.0069,
    lng: 79.8106,
    category: 'auroville',
    description: 'Gleaming golden sphere surrounded by peaceful red-earth banyan gardens.',
    descriptionTa: 'தங்க நிற கோள வடிவ அமைதி மையம்.',
    fastTravel: true,
  },
  {
    id: 'paradise_beach',
    name: 'Paradise Beach & Boat House',
    nameTa: 'பாரடைஸ் கடற்கரை',
    district: 'Paradise Beach',
    x: 204,
    z: 248,
    lat: 11.8837,
    lng: 79.8199,
    category: 'beach',
    description: 'Golden sandbar accessible via Chunnambar jetty and coastal speedboats.',
    descriptionTa: 'படகில் சென்று ரசிக்கக்கூடிய தங்க மணல் கடற்கரை.',
    fastTravel: true,
  },
  {
    id: 'secret_french_arch',
    name: 'Secret Heritage Arch',
    nameTa: 'ரகசிய பிரெஞ்சு வளைவு',
    district: 'White Town (French Quarter)',
    x: 102,
    z: -148,
    lat: 11.9408,
    lng: 79.8325,
    category: 'secret',
    description: 'Hidden pastel courtyard with an ancient stone plaque & golden relic.',
    descriptionTa: 'வெள்ளை நகரின் மறைந்திருக்கும் அழகிய முற்றம்.',
  },
  {
    id: 'secret_banyan',
    name: 'Whispering Banyan Shrine',
    nameTa: 'ரகசிய ஆலமரம்',
    district: 'Auroville Sanctuary',
    x: -146,
    z: -292,
    lat: 12.0112,
    lng: 79.8141,
    category: 'secret',
    description: 'Quiet grove north of Auroville concealing an ancient coastal compass.',
    descriptionTa: 'பழமையான திசைகாட்டி மறைந்திருக்கும் ஆலமரச் சோலை.',
  },
  {
    id: 'secret_jetty',
    name: 'Dawn Fisher Jetty',
    nameTa: 'விடியல் மீன்பிடி படகுத்துறை',
    district: 'Paradise Beach',
    x: 238,
    z: 274,
    lat: 11.8812,
    lng: 79.8245,
    category: 'secret',
    description: 'Easternmost sandbar tip overlooking endless Bay of Bengal waves.',
    descriptionTa: 'கிழக்கு முனையில் உள்ள அமைதியான படகுத்துறை.',
  },
];

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  supercar: {
    type: 'supercar',
    name: 'Kovalam Apex RS',
    nameTa: 'கோவளம் ஏபெக்ஸ் RS',
    category: 'Supercar',
    maxSpeed: 54,
    accel: 34,
    brake: 42,
    turnRate: 2.35,
    driftGrip: 0.92,
    nitroMult: 1.55,
    length: 4.5,
    width: 2.0,
    height: 1.22,
    wheelRadius: 0.38,
    defaultColor: '#e85d3f',
    secondaryColor: '#1b2230',
    price: 9500,
    description: 'Track-bred mid-engine coupe tuned for ECR highway runs.',
  },
  sportscar: {
    type: 'sportscar',
    name: 'Coromandel GT',
    nameTa: 'கோரமண்டல் GT',
    category: 'Sports Car',
    maxSpeed: 44,
    accel: 26,
    brake: 36,
    turnRate: 2.25,
    driftGrip: 0.89,
    nitroMult: 1.45,
    length: 4.4,
    width: 1.92,
    height: 1.32,
    wheelRadius: 0.37,
    defaultColor: '#2563eb',
    secondaryColor: '#f8fafc',
    price: 4800,
    description: 'Nimble coastal grand tourer perfect for White Town drifting.',
  },
  suv: {
    type: 'suv',
    name: 'Bay Cruiser 4x4',
    nameTa: 'பே குரூசர் 4x4',
    category: 'SUV',
    maxSpeed: 34,
    accel: 19,
    brake: 30,
    turnRate: 1.85,
    driftGrip: 0.94,
    nitroMult: 1.35,
    length: 4.8,
    width: 2.08,
    height: 1.86,
    wheelRadius: 0.46,
    defaultColor: '#3f5a4a',
    secondaryColor: '#23282e',
    price: 3600,
    description: 'Sturdy touring SUV built for Auroville red-earth trails.',
  },
  indiancar: {
    type: 'indiancar',
    name: 'Pondy Swift Hatch',
    nameTa: 'பாண்டி ஸ்விஃப்ட்',
    category: 'City Car',
    maxSpeed: 31,
    accel: 18,
    brake: 28,
    turnRate: 2.4,
    driftGrip: 0.93,
    nitroMult: 1.35,
    length: 3.9,
    width: 1.76,
    height: 1.54,
    wheelRadius: 0.33,
    defaultColor: '#f5f2ea',
    secondaryColor: '#334155',
    price: 1600,
    description: 'Zippy Indian hatchback built for narrow Mission Street lanes.',
  },
  motorcycle: {
    type: 'motorcycle',
    name: 'Vayu 650 Street',
    nameTa: 'வாயு 650 பைக்',
    category: 'Motorcycle',
    maxSpeed: 42,
    accel: 30,
    brake: 34,
    turnRate: 2.75,
    driftGrip: 0.91,
    nitroMult: 1.5,
    length: 2.25,
    width: 0.85,
    height: 1.25,
    wheelRadius: 0.34,
    defaultColor: '#f2a93b',
    secondaryColor: '#1e293b',
    price: 2200,
    description: 'Iconic Pondicherry coastal cruiser with thrilling acceleration.',
  },
  scooter: {
    type: 'scooter',
    name: 'Breeze EV Scooter',
    nameTa: 'ப்ரீஸ் ஸ்கூட்டர்',
    category: 'Scooter',
    maxSpeed: 24,
    accel: 17,
    brake: 24,
    turnRate: 2.9,
    driftGrip: 0.95,
    nitroMult: 1.3,
    length: 1.85,
    width: 0.72,
    height: 1.15,
    wheelRadius: 0.24,
    defaultColor: '#38bdf8',
    secondaryColor: '#f8fafc',
    price: 850,
    description: 'The classic Pondy way to cruise French Quarter cafés.',
  },
  auto: {
    type: 'auto',
    name: 'Pondy Auto Rickshaw',
    nameTa: 'பாண்டி ஆட்டோ',
    category: 'Auto Rickshaw',
    maxSpeed: 22,
    accel: 16,
    brake: 24,
    turnRate: 3.1,
    driftGrip: 0.9,
    nitroMult: 1.4,
    length: 2.65,
    width: 1.38,
    height: 1.72,
    wheelRadius: 0.25,
    defaultColor: '#eab308',
    secondaryColor: '#15803d',
    price: 1100,
    description: 'Beloved yellow-and-green three-wheeler with unbelievable cornering.',
  },
  bus: {
    type: 'bus',
    name: 'PRTC City Bus',
    nameTa: 'நகரப் பேருந்து',
    category: 'Bus',
    maxSpeed: 24,
    accel: 10,
    brake: 18,
    turnRate: 1.35,
    driftGrip: 0.96,
    nitroMult: 1.25,
    length: 9.2,
    width: 2.55,
    height: 3.05,
    wheelRadius: 0.5,
    defaultColor: '#f4c542',
    secondaryColor: '#1d4ed8',
    price: 5500,
    description: 'Full-length Puducherry municipal coach operating along Anna Salai.',
  },
  truck: {
    type: 'truck',
    name: 'Harbor Cargo Truck',
    nameTa: 'சரக்கு லாரி',
    category: 'Truck',
    maxSpeed: 22,
    accel: 11,
    brake: 20,
    turnRate: 1.45,
    driftGrip: 0.96,
    nitroMult: 1.28,
    length: 7.4,
    width: 2.45,
    height: 2.9,
    wheelRadius: 0.52,
    defaultColor: '#d97706',
    secondaryColor: '#b91c1c',
    price: 4200,
    description: 'Heavy decorated Indian cargo carrier with loud air horn.',
  },
  boat: {
    type: 'boat',
    name: 'Chunnambar Speedboat',
    nameTa: 'சுண்ணாம்பாறு படகு',
    category: 'Boat',
    maxSpeed: 32,
    accel: 16,
    brake: 14,
    turnRate: 1.65,
    driftGrip: 0.88,
    nitroMult: 1.45,
    length: 6.2,
    width: 2.2,
    height: 1.35,
    wheelRadius: 0.0,
    defaultColor: '#ffffff',
    secondaryColor: '#0284c7',
    price: 6000,
    isWater: true,
    description: 'Open-deck Bay of Bengal launch moored near Paradise Beach jetty.',
  },
};

export interface ParkedVehicleSpawn {
  id: string;
  type: VehicleType;
  x: number;
  z: number;
  yaw: number;
  color?: string;
}

export const INITIAL_VEHICLES: ParkedVehicleSpawn[] = [
  // Right near player spawn on Goubert Avenue / White Town
  { id: 'v_start_bike', type: 'motorcycle', x: 160, z: -8, yaw: 0, color: '#f2a93b' },
  { id: 'v_start_auto', type: 'auto', x: 162, z: -26, yaw: 0.1 },
  { id: 'v_start_scoot', type: 'scooter', x: 158, z: 18, yaw: Math.PI },
  { id: 'v_wt_super', type: 'supercar', x: 132, z: -56, yaw: 0, color: '#e85d3f' },
  { id: 'v_wt_sport', type: 'sportscar', x: 72, z: 68, yaw: Math.PI / 2, color: '#2563eb' },
  { id: 'v_wt_cafe_scoot', type: 'scooter', x: 108, z: -84, yaw: 0.8, color: '#fb7185' },
  { id: 'v_bharathi_suv', type: 'suv', x: 74, z: -28, yaw: Math.PI },
  { id: 'v_mission_hatch', type: 'indiancar', x: -24, z: -20, yaw: 0, color: '#f5f2ea' },
  { id: 'v_mg_auto', type: 'auto', x: -82, z: 64, yaw: 0 },
  { id: 'v_mg_hatch', type: 'indiancar', x: -90, z: -115, yaw: Math.PI, color: '#dc2626' },
  { id: 'v_bus_1', type: 'bus', x: -214, z: 62, yaw: Math.PI / 2 },
  { id: 'v_bus_2', type: 'bus', x: -214, z: 140, yaw: -Math.PI / 2 },
  { id: 'v_truck_harbor', type: 'truck', x: -168, z: 204, yaw: Math.PI / 2 },
  { id: 'v_ecr_super', type: 'supercar', x: -274, z: -120, yaw: 0, color: '#0ea5e9' },
  { id: 'v_auro_bike', type: 'motorcycle', x: -176, z: -218, yaw: -0.6, color: '#10b981' },
  { id: 'v_rail_suv', type: 'suv', x: 24, z: 186, yaw: Math.PI / 2, color: '#1e293b' },
  // Speedboats in the Bay of Bengal & Chunnambar jetty
  { id: 'v_boat_rock', type: 'boat', x: 234, z: 14, yaw: 0 },
  { id: 'v_boat_paradise', type: 'boat', x: 226, z: 206, yaw: Math.PI / 2 },
  { id: 'v_boat_north', type: 'boat', x: 238, z: -130, yaw: Math.PI },
];

export const NPC_SPAWN_POINTS: Array<{ x: number; z: number; role: 'tourist' | 'shopkeeper' | 'police' | 'racer' | 'mentor'; name: string; nameTa: string; lineEn: string; lineTa: string }> = [
  { x: 175, z: -14, role: 'mentor', name: 'Meera (Guide)', nameTa: 'மீரா', lineEn: 'Welcome to Pondicherry! Grab the Vayu bike nearby and explore Rock Beach and White Town.', lineTa: 'புதுச்சேரிக்கு நல்வரவு! அருகிலுள்ள பைக்கை எடுத்து பாறை கடற்கரையை சுற்றிப்பாருங்கள்!' },
  { x: 177, z: -42, role: 'tourist', name: 'Lucas (Traveler)', nameTa: 'லூகாஸ்', lineEn: 'The morning light at Gandhi Statue is unreal. Have you snapped a photo with E yet?', lineTa: 'காந்தி சிலை அருகே காலை வெளிச்சம் அருமை! புகைப்படம் எடுத்துப் பாருங்கள்.' },
  { x: 118, z: -76, role: 'shopkeeper', name: 'Suresh (Café Host)', nameTa: 'சுரேஷ்', lineEn: 'Hot filter coffee and butter croissants are ready! Press E at the café to refuel.', lineTa: 'சூடான பில்டர் காபியும் குரோசான்டும் தயார்!' },
  { x: 142, z: -10, role: 'police', name: 'Inspector Velu', nameTa: 'ஆய்வாளர் வேலு', lineEn: 'Keep it smooth inside White Town, hero — save the nitro boost for the Coastal Highway!', lineTa: 'வெள்ளை நகரத்தில் பாதுகாப்பாக ஓட்டுங்கள்; வேகத்தை கடற்கரை சாலையில் காட்டுங்கள்!' },
  { x: 46, z: -108, role: 'shopkeeper', name: 'Lakshmi (Flower Stall)', nameTa: 'லட்சுமி', lineEn: 'Blessings from Manakula Vinayagar! The temple gopuram gleams brightest at sunset.', lineTa: 'மணக்குள விநாயகரின் அருள் கிடைக்கட்டும்!' },
  { x: -72, z: 54, role: 'racer', name: 'Arjun (Street Racer)', nameTa: 'அர்ஜுன்', lineEn: 'Think you can handle the Coastal Highway Race? Press Tab to check the rival missions!', lineTa: 'கடற்கரை சாலை பந்தயத்தில் என்னை வெல்ல முடியுமா?' },
  { x: -196, z: 100, role: 'tourist', name: 'Priya (Student)', nameTa: 'பிரியா', lineEn: 'The PRTC buses run straight up to Auroville Road. Or borrow a yellow auto!', lineTa: 'ஆரோவில் போக பேருந்து தயார், அல்லது ஆட்டோவில் செல்லலாம்!' },
  { x: -194, z: -222, role: 'mentor', name: 'Aarav (Auroville Host)', nameTa: 'ஆரவ்', lineEn: 'Listen to the silence beneath the golden Matrimandir dome. A hidden relic lies north.', lineTa: 'மாத்ரிமந்திரின் அமைதியை அனுபவியுங்கள்.' },
  { x: 194, z: 242, role: 'racer', name: 'Kavi (Boat Captain)', nameTa: 'கவி', lineEn: 'My speedboat is bobbing in the Chunnambar lagoon — press F near the pier to sail!', lineTa: 'படகு தயாராக உள்ளது! கடலில் பயணிக்க F அழுத்துங்கள்.' },
];

export const SECRET_RELIC_POSITIONS: Vec2[] = [
  { x: 102, z: -148 },
  { x: -146, z: -292 },
  { x: 238, z: 274 },
  { x: 148, z: 102 },
  { x: -56, z: 146 },
];

// Player starting position right at Rock Beach / White Town edge facing Gandhi Statue & Bay of Bengal
export const PLAYER_SPAWN = {
  x: 164,
  z: -12,
  yaw: 0.4, // Looking slightly toward sea & Gandhi Statue
};
