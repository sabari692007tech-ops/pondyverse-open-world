import type { MissionCategory, MissionDef, Vec2, VehicleType } from './types';

// Hand-crafted iconic first 10 levels matching the player's brief
const CORE_MISSIONS: MissionDef[] = [
  {
    id: 1,
    title: 'Welcome to Pondy',
    titleTa: 'புதுச்சேரிக்கு நல்வரவு',
    category: 'story',
    district: 'Rock Beach / Promenade',
    giver: 'Meera (Guide)',
    giverTa: 'மீரா',
    briefEn: 'Walk north along Goubert Avenue to the Gandhi Statue Pavilion and take in the Bay of Bengal sunrise.',
    briefTa: 'குபேர் சாலையில் வடக்கு நோக்கி காந்தி சிலையைச் சென்று பாருங்கள்.',
    completeEn: 'Vanakkam! Pondicherry welcomes you — White Town is open for exploration.',
    completeTa: 'வணக்கம்! வெள்ளை நகரத்தை சுற்றிப்பார்க்க தயாரா?',
    startX: 164,
    startZ: -12,
    targetX: 184,
    targetZ: -48,
    rewardMoney: 350,
    rewardXp: 120,
    radius: 12,
  },
  {
    id: 2,
    title: 'First Bike Ride',
    titleTa: 'முதல் பைக் பயணம்',
    category: 'race',
    district: 'White Town (French Quarter)',
    giver: 'Meera (Guide)',
    giverTa: 'மீரா',
    briefEn: 'Hop on the Vayu 650 motorcycle (press F) and cruise smoothly down Goubert Ave to the Lighthouse.',
    briefTa: 'வாயு 650 பைக்கில் ஏறி கலங்கரை விளக்கம் வரை செல்லுங்கள்.',
    completeEn: 'Clean riding! That coastal breeze hits different on two wheels.',
    completeTa: 'அருமையான பைக் ஓட்டம்!',
    startX: 160,
    startZ: -8,
    targetX: 148,
    targetZ: 86,
    checkpoints: [
      { x: 168, z: 18 },
      { x: 168, z: 54 },
      { x: 148, z: 86 },
    ],
    rewardMoney: 500,
    rewardXp: 160,
    recommendedVehicle: 'motorcycle',
    radius: 13,
  },
  {
    id: 3,
    title: 'Explore White Town',
    titleTa: 'வெள்ளை நகர உலா',
    category: 'explore',
    district: 'White Town (French Quarter)',
    giver: 'Suresh (Café Host)',
    giverTa: 'சுரேஷ்',
    briefEn: 'Visit Bharathi Park’s Aayi Mandapam, then stop by Coromandel Heritage Café for fresh filter coffee.',
    briefTa: 'பாரதி பூங்கா ஆயி மண்டபத்தைப் பார்த்துவிட்டு கோரமண்டல் கஃபே செல்லுங்கள்.',
    completeEn: 'You’ve mastered the mustard-yellow French Quarter alleys!',
    completeTa: 'பிரெஞ்சு காலனித்துவ தெருக்களை சிறப்பாகச் சுற்றிப்பார்த்தீர்கள்!',
    startX: 114,
    startZ: -74,
    targetX: 114,
    targetZ: -74,
    checkpoints: [
      { x: 102, z: 6 },
      { x: 132, z: -36 },
      { x: 114, z: -74 },
    ],
    rewardMoney: 600,
    rewardXp: 190,
    radius: 12,
  },
  {
    id: 4,
    title: 'Beach Race',
    titleTa: 'கடற்கரை பந்தயம்',
    category: 'race',
    district: 'Rock Beach / Promenade',
    giver: 'Arjun (Street Racer)',
    giverTa: 'அர்ஜுன்',
    briefEn: 'Tear up Promenade Beach Road from the Lighthouse to the north end before the clock runs out!',
    briefTa: 'கலங்கரை விளக்கத்திலிருந்து வடக்கு கடற்கரை வரை வேகமாகப் பந்தயத்தில் ஓடுங்கள்!',
    completeEn: 'Lightning pace! The Promenade crowd is cheering your name.',
    completeTa: 'மின்னல் வேகம்! கடற்கரை முழுவதும் உங்களைப் பாராட்டுகிறது.',
    startX: 168,
    startZ: 88,
    targetX: 168,
    targetZ: -178,
    checkpoints: [
      { x: 168, z: 40 },
      { x: 168, z: -20 },
      { x: 168, z: -96 },
      { x: 168, z: -178 },
    ],
    rewardMoney: 850,
    rewardXp: 240,
    recommendedVehicle: 'sportscar',
    timeLimitSec: 55,
    radius: 14,
  },
  {
    id: 5,
    title: 'Find the Missing Package',
    titleTa: 'காணாமல் போன பொதி',
    category: 'hunt',
    district: 'Mission Street',
    giver: 'Lakshmi (Flower Stall)',
    giverTa: 'லட்சுமி',
    briefEn: 'A silk courier parcel fell near Mission Street Bazaar. Retrieve it and deliver it to Manakula Vinayagar Temple.',
    briefTa: 'மிஷன் தெரு சந்தையில் தவறிய பொதியை எடுத்து மணக்குள விநாயகர் கோயிலில் சேருங்கள்.',
    completeEn: 'Nandri! You saved the temple festival delivery just in time.',
    completeTa: 'நன்றி! திருவிழா பொதியை சரியான நேரத்தில் சேர்த்தீர்கள்.',
    startX: 42,
    startZ: -112,
    targetX: 42,
    targetZ: -120,
    checkpoints: [
      { x: -54, z: -48 },
      { x: -28, z: -102 },
      { x: 42, z: -120 },
    ],
    rewardMoney: 900,
    rewardXp: 260,
    radius: 12,
  },
  {
    id: 6,
    title: 'Night Street Challenge',
    titleTa: 'இரவு வீதி சவால்',
    category: 'rival',
    district: 'MG Road',
    giver: 'Arjun (Street Racer)',
    giverTa: 'அர்ஜுன்',
    briefEn: 'Thread the glowing intersections along MG Road and Bussy Street using drift corners and nitro!',
    briefTa: 'எம்.ஜி சாலை மற்றும் புஸ்ஸி தெருவில் டிரிஃப்ட் அடித்து சவாலை வெல்லுங்கள்!',
    completeEn: 'Unstoppable neon flow through MG Road!',
    completeTa: 'எம்.ஜி சாலையில் அசத்தலான வெற்றி!',
    startX: -86,
    startZ: 126,
    targetX: -86,
    targetZ: -176,
    checkpoints: [
      { x: -86, z: 48 },
      { x: -28, z: -36 },
      { x: -86, z: -102 },
      { x: -86, z: -176 },
    ],
    rewardMoney: 1100,
    rewardXp: 300,
    recommendedVehicle: 'supercar',
    timeLimitSec: 60,
    radius: 14,
  },
  {
    id: 7,
    title: 'Rescue Mission',
    titleTa: 'மீட்புப் பணி',
    category: 'rescue',
    district: 'Pondicherry Bus Stand',
    giver: 'Inspector Velu',
    giverTa: 'ஆய்வாளர் வேலு',
    briefEn: 'A stranded tourist family needs urgent escort from Pondicherry Bus Stand to Sacred Heart Basilica.',
    briefTa: 'பேருந்து நிலையத்திலிருந்து சுற்றுலாப் பயணிகளை இருதய ஆண்டவர் தேவாலயத்திற்குப் பாதுகாப்பாக அழைத்துச் செல்லுங்கள்.',
    completeEn: 'Safe arrival! Inspector Velu commends your rapid response.',
    completeTa: 'பாதுகாப்பான மீட்பு! ஆய்வாளர் வேலு உங்களைப் பாராட்டினார்.',
    startX: -206,
    startZ: 102,
    targetX: -48,
    targetZ: 158,
    checkpoints: [
      { x: -176, z: 126 },
      { x: -86, z: 126 },
      { x: -48, z: 158 },
    ],
    rewardMoney: 1250,
    rewardXp: 340,
    recommendedVehicle: 'suv',
    timeLimitSec: 70,
    radius: 15,
  },
  {
    id: 8,
    title: 'Coastal Highway Race',
    titleTa: 'கடற்கரை சாலை பந்தயம்',
    category: 'race',
    district: 'Coastal Highway (ECR)',
    giver: 'Arjun (Street Racer)',
    giverTa: 'அர்ஜுன்',
    briefEn: 'Full throttle north-to-south sprint down the East Coast Road highway toward Chunnambar!',
    briefTa: 'கிழக்கு கடற்கரை சாலையில் வடக்கிலிருந்து தெற்கு நோக்கி முழு வேகத்தில் பறந்து செல்லுங்கள்!',
    completeEn: 'Top speed record shattered on the ECR!',
    completeTa: 'ECR சாலையில் புதிய வேகச் சாதனை!',
    startX: -280,
    startZ: -270,
    targetX: -280,
    targetZ: 272,
    checkpoints: [
      { x: -280, z: -180 },
      { x: -280, z: -36 },
      { x: -280, z: 126 },
      { x: -280, z: 272 },
    ],
    rewardMoney: 1500,
    rewardXp: 400,
    recommendedVehicle: 'supercar',
    timeLimitSec: 55,
    radius: 16,
  },
  {
    id: 9,
    title: 'Anime Rival Challenge',
    titleTa: 'அனிமே போட்டி சவால்',
    category: 'rival',
    district: 'Auroville Sanctuary',
    giver: 'Aarav (Auroville Host)',
    giverTa: 'ஆரவ்',
    briefEn: 'Outrun the rival street crew across the red-earth Auroville loop and reach the golden Matrimandir.',
    briefTa: 'ஆரோவில் சாலையில் போட்டியாளர்களை முந்தி தங்க மாத்ரிமந்திரை அடையுங்கள்!',
    completeEn: 'Respect earned! You conquered the Auroville circuit.',
    completeTa: 'ஆரோவில் சுற்றில் மகத்தான வெற்றி!',
    startX: -86,
    startZ: -270,
    targetX: -206,
    targetZ: -245,
    checkpoints: [
      { x: -176, z: -270 },
      { x: -280, z: -270 },
      { x: -206, z: -245 },
    ],
    rewardMoney: 1800,
    rewardXp: 450,
    recommendedVehicle: 'sportscar',
    timeLimitSec: 55,
    radius: 15,
  },
  {
    id: 10,
    title: 'The Secret of Pondy',
    titleTa: 'புதுச்சேரியின் ரகசியம்',
    category: 'boss',
    district: 'Paradise Beach',
    giver: 'Kavi (Boat Captain)',
    giverTa: 'கவி',
    briefEn: 'Sail from the Chunnambar lagoon to Paradise Beach’s hidden Dawn Jetty to uncover the first ancient compass.',
    briefTa: 'சுண்ணாம்பாறு படகில் பாரடைஸ் கடற்கரையின் ரகசிய திசைகாட்டியைக் கண்டறியுங்கள்!',
    completeEn: 'Chapter 1 Complete! The Legend of Pondyverse begins to unfold.',
    completeTa: 'அத்தியாயம் 1 நிறைவடைந்தது! பாண்டிவர்ஸ் சகாப்தம் தொடங்குகிறது.',
    startX: 194,
    startZ: 242,
    targetX: 238,
    targetZ: 274,
    checkpoints: [
      { x: 204, z: 248 },
      { x: 238, z: 274 },
    ],
    rewardMoney: 2500,
    rewardXp: 600,
    recommendedVehicle: 'boat',
    requiresBoat: false,
    radius: 16,
  },
];

// Real Pondicherry route nodes used to generate rich, varied Missions 11–100 across the entire map
const NODES: Array<{ name: string; nameTa: string; district: string; x: number; z: number; giver: string; giverTa: string }> = [
  { name: 'Rock Beach', nameTa: 'பாறை கடற்கரை', district: 'Rock Beach / Promenade', x: 184, z: 8, giver: 'Meera', giverTa: 'மீரா' },
  { name: 'Gandhi Statue', nameTa: 'காந்தி சிலை', district: 'Rock Beach / Promenade', x: 184, z: -48, giver: 'Lucas', giverTa: 'லூகாஸ்' },
  { name: 'Promenade North', nameTa: 'வடக்கு நடைபாதை', district: 'Rock Beach / Promenade', x: 184, z: -128, giver: 'Inspector Velu', giverTa: 'ஆய்வாளர் வேலு' },
  { name: 'Lighthouse', nameTa: 'கலங்கரை விளக்கம்', district: 'White Town (French Quarter)', x: 148, z: 86, giver: 'Kavi', giverTa: 'கவி' },
  { name: 'Bharathi Park', nameTa: 'பாரதி பூங்கா', district: 'Bharathi Park', x: 102, z: 6, giver: 'Meera', giverTa: 'மீரா' },
  { name: 'Coromandel Café', nameTa: 'கோரமண்டல் கஃபே', district: 'White Town (French Quarter)', x: 114, z: -74, giver: 'Suresh', giverTa: 'சுரேஷ்' },
  { name: 'Rue Dumas Arcade', nameTa: 'டுமாஸ் தெரு', district: 'White Town (French Quarter)', x: 132, z: -140, giver: 'Lucas', giverTa: 'லூகாஸ்' },
  { name: 'Manakula Temple', nameTa: 'மணக்குள கோயில்', district: 'Mission Street', x: 42, z: -120, giver: 'Lakshmi', giverTa: 'லட்சுமி' },
  { name: 'Mission Bazaar', nameTa: 'மிஷன் சந்தை', district: 'Mission Street', x: -54, z: -48, giver: 'Lakshmi', giverTa: 'லட்சுமி' },
  { name: 'MG Road Plaza', nameTa: 'எம்.ஜி சதுக்கம்', district: 'MG Road', x: -86, z: 82, giver: 'Arjun', giverTa: 'அர்ஜுன்' },
  { name: 'Sacred Heart Basilica', nameTa: 'இருதய ஆண்டவர் ஆலயம்', district: 'Railway Station District', x: -48, z: 158, giver: 'Priya', giverTa: 'பிரியா' },
  { name: 'Railway Station', nameTa: 'ரயில் நிலையம்', district: 'Railway Station District', x: 42, z: 214, giver: 'Inspector Velu', giverTa: 'ஆய்வாளர் வேலு' },
  { name: 'Bus Stand', nameTa: 'பேருந்து நிலையம்', district: 'Pondicherry Bus Stand', x: -214, z: 102, giver: 'Priya', giverTa: 'பிரியா' },
  { name: 'Auroville Matrimandir', nameTa: 'மாத்ரிமந்திர்', district: 'Auroville Sanctuary', x: -206, z: -245, giver: 'Aarav', giverTa: 'ஆரவ்' },
  { name: 'ECR North Gate', nameTa: 'ECR வடக்கு வாயில்', district: 'Coastal Highway (ECR)', x: -280, z: -260, giver: 'Arjun', giverTa: 'அர்ஜுன்' },
  { name: 'ECR South Junction', nameTa: 'ECR தெற்கு சந்திப்பு', district: 'Coastal Highway (ECR)', x: -280, z: 250, giver: 'Arjun', giverTa: 'அர்ஜுன்' },
  { name: 'Paradise Beach', nameTa: 'பாரடைஸ் கடற்கரை', district: 'Paradise Beach', x: 204, z: 248, giver: 'Kavi', giverTa: 'கவி' },
  { name: 'Secret French Arch', nameTa: 'ரகசிய வளைவு', district: 'White Town (French Quarter)', x: 102, z: -148, giver: 'Suresh', giverTa: 'சுரேஷ்' },
  { name: 'Whispering Banyan', nameTa: 'ஆலமரச் சோலை', district: 'Auroville Sanctuary', x: -146, z: -292, giver: 'Aarav', giverTa: 'ஆரவ்' },
  { name: 'Anna Salai Market', nameTa: 'அண்ணா சாலை சந்தை', district: 'Anna Salai & Markets', x: -176, z: -28, giver: 'Lakshmi', giverTa: 'லட்சுமி' },
];

const CATEGORIES: MissionCategory[] = [
  'story',
  'race',
  'explore',
  'hunt',
  'rescue',
  'rival',
  'photo',
  'puzzle',
  'boat',
  'boss',
];

const VEHICLES_ROT: VehicleType[] = [
  'motorcycle',
  'sportscar',
  'supercar',
  'auto',
  'suv',
  'scooter',
  'indiancar',
  'bus',
  'truck',
  'boat',
];

const TITLE_TEMPLATES: Record<MissionCategory, Array<[string, string]>> = {
  story: [
    ['Sunset Boulevard', 'அந்திப் பொழுது சாலை'],
    ['The French Letter', 'பிரெஞ்சு கடிதம்'],
    ['Echoes of Bharathi', 'பாரதியின் எதிரொலி'],
    ['Harbor Dispatch', 'துறைமுக செய்தி'],
  ],
  race: [
    ['Grand Prix Sprint', 'கிராண்ட் பிரிக்ஸ் ஓட்டம்'],
    ['Coromandel Drift Cup', 'கோரமண்டல் டிரிஃப்ட் கோப்பை'],
    ['Monsoon Rush', 'மழைக்கால வேகம்'],
    ['Midnight Expressway', 'நள்ளிரவு நெடுஞ்சாலை'],
  ],
  explore: [
    ['Lantern Walk', 'விளக்கு நடை'],
    ['Courtyard Trail', 'முற்றப் பாதை'],
    ['Heritage Footsteps', 'பாரம்பரியப் பயணம்'],
    ['Breezy Detour', 'காற்று உலா'],
  ],
  hunt: [
    ['Missing Spice Crate', 'காணாத மசாலா பெட்டி'],
    ['Lost Film Roll', 'தொலைந்த பிலிம் ரோல்'],
    ['Golden Token Hunt', 'தங்க நாணயத் தேடல்'],
    ['Silk Parcel Recovery', 'பட்டுப் பொதி மீட்பு'],
  ],
  rescue: [
    ['Quick Escort', 'அவசர பாதுகாப்பு'],
    ['Stormy Transfer', 'புயல் மீட்பு'],
    ['Medical Dash', 'மருத்துவ அவசரம்'],
    ['Lost Traveler Aid', 'வழிதவறிய பயணி'],
  ],
  rival: [
    ['Rival Showdown', 'போட்டி மோதல்'],
    ['Neon Drift Duel', 'நியான் டிரிஃப்ட் போட்டி'],
    ['Street Crown', 'வீதி மகுடம்'],
    ['Apex Rematch', 'ஏபெக்ஸ் மறுபோட்டி'],
  ],
  photo: [
    ['Postcard Frame', 'அஞ்சலட்டை புகைப்படம்'],
    ['Golden Hour Shot', 'தங்க நேரப் படம்'],
    ['Architecture Study', 'கட்டிடக்கலை படம்'],
    ['Coastal Panorama', 'கடற்கரை காட்சி'],
  ],
  puzzle: [
    ['Three-Chime Clue', 'மூன்று மணி குறிப்பு'],
    ['Compass Alignment', 'திசைகாட்டி புதிர்'],
    ['Colonial Cipher', 'காலனித்துவ குறியீடு'],
    ['Banyan Riddle', 'ஆலமரப் புதிர்'],
  ],
  boat: [
    ['Bay Crossing', 'விரிகுடா பயணம்'],
    ['Lagoon Relay', 'கழிமுக ஓட்டம்'],
    ['Dawn Patrol', 'விடியல் ரோந்து'],
    ['Breakwater Dash', 'பாறைத்தடுப்பு ஓட்டம்'],
  ],
  boss: [
    ['Syndicate Captain', 'தலைவன் சவால்'],
    ['Stormlord Trial', 'புயல் அரசன் சோதனை'],
    ['Champion of Pondy', 'புதுச்சேரி சாம்பியன்'],
    ['Legend of Pondyverse', 'பாண்டிவர்ஸ் காவியம்'],
  ],
};

function generateCampaignMissions(): MissionDef[] {
  const list: MissionDef[] = [...CORE_MISSIONS];

  for (let id = 11; id <= 100; id++) {
    const chapter = Math.floor((id - 1) / 10) + 1;
    const isBoss = id % 10 === 0;
    const cat: MissionCategory = isBoss
      ? 'boss'
      : CATEGORIES[(id * 3 + chapter) % (CATEGORIES.length - 1)];

    const nA = NODES[(id * 7) % NODES.length];
    const nB = NODES[(id * 11 + 5) % NODES.length];
    const nMid = NODES[(id * 5 + 3) % NODES.length];

    const tplList = TITLE_TEMPLATES[cat];
    const [baseEn, baseTa] = tplList[(id + chapter) % tplList.length];

    const title = id === 100
      ? 'Legend of Pondyverse'
      : isBoss
        ? `Chapter ${chapter} Boss: ${baseEn}`
        : `${baseEn} (${nB.name})`;
    const titleTa = id === 100
      ? 'பாண்டிவர்ஸ் சகாப்தம்'
      : `${baseTa} – ${nB.nameTa}`;

    const checkpoints: Vec2[] | undefined =
      cat === 'race' || cat === 'rival' || cat === 'hunt' || cat === 'boss' || cat === 'explore'
        ? [
            { x: Math.round((nA.x + nMid.x) / 2), z: Math.round((nA.z + nMid.z) / 2) },
            { x: nMid.x, z: nMid.z },
            { x: nB.x, z: nB.z },
          ]
        : undefined;

    const isBoat = cat === 'boat';
    const targetX = isBoat ? 236 : nB.x;
    const targetZ = isBoat ? -120 + ((id * 47) % 340) : nB.z;
    const startX = isBoat ? 228 : nA.x;
    const startZ = isBoat ? 14 : nA.z;

    const briefEn = isBoat
      ? `Launch a speedboat along the Bay of Bengal from Rock Beach to the coastal marker.`
      : cat === 'photo'
        ? `Reach ${nB.name} and press E to snap a souvenir photograph of ${nB.district}.`
        : cat === 'hunt'
          ? `Track down the hidden cache between ${nMid.name} and ${nB.name}.`
          : cat === 'rescue'
            ? `Escort the local contact swiftly from ${nA.name} to ${nB.name}.`
            : cat === 'race' || cat === 'rival'
              ? `Hit all checkpoints from ${nA.name} through ${nMid.name} to ${nB.name} against the clock!`
              : isBoss
                ? `Chapter ${chapter} finale! Prove your mastery across Pondicherry ending at ${nB.name}.`
                : `Travel to ${nB.name} in ${nB.district} to assist ${nB.giver}.`;

    const briefTa = isBoat
      ? `பாறை கடற்கரையிலிருந்து படகில் கிழக்கு கடற்கரை குறிப்பிட்ட இடத்தை அடையுங்கள்.`
      : `${nB.district} பகுதியில் உள்ள ${nB.nameTa} இடத்திற்குச் சென்று பணியை முடியுங்கள்.`;

    const rewardMoney = Math.round((450 + id * 85) * (isBoss ? 1.8 : 1));
    const rewardXp = Math.round((140 + id * 22) * (isBoss ? 1.7 : 1));
    const recVeh = isBoat ? 'boat' : VEHICLES_ROT[(id + chapter) % (VEHICLES_ROT.length - 1)];

    list.push({
      id,
      title,
      titleTa,
      category: cat,
      district: isBoat ? 'Bay of Bengal' : nB.district,
      giver: nA.giver,
      giverTa: nA.giverTa,
      briefEn,
      briefTa,
      completeEn:
        id === 100
          ? 'All 100 Missions Complete! You are the undisputed Legend of Pondyverse!'
          : `Mission ${id} cleared! Earned ₹${rewardMoney.toLocaleString()} and ${rewardXp} XP.`,
      completeTa:
        id === 100
          ? '100 பணிகளும் முடிந்தன! நீங்கள் பாண்டிவர்ஸின் நாயகன்!'
          : `பணி ${id} முடிந்தது!`,
      startX,
      startZ,
      targetX,
      targetZ,
      checkpoints: isBoat
        ? [
            { x: 242, z: (startZ + targetZ) / 2 },
            { x: targetX, z: targetZ },
          ]
        : checkpoints,
      rewardMoney,
      rewardXp,
      recommendedVehicle: recVeh,
      requiresBoat: isBoat,
      timeLimitSec:
        cat === 'race' || cat === 'rival' || cat === 'rescue' || isBoss
          ? Math.max(48, 88 - Math.floor(chapter * 2.5))
          : undefined,
      radius: isBoat ? 20 : 14,
    });
  }

  return list;
}

export const ALL_MISSIONS: MissionDef[] = generateCampaignMissions();

export function getMissionById(id: number): MissionDef | undefined {
  return ALL_MISSIONS.find((m) => m.id === id);
}

export const MISSION_CATEGORY_LABELS: Record<MissionCategory, string> = {
  story: 'Story',
  race: 'Race',
  explore: 'Explore',
  hunt: 'Treasure',
  rescue: 'Rescue',
  rival: 'Rival',
  photo: 'Photo',
  puzzle: 'Puzzle',
  boat: 'Boat',
  boss: 'Boss',
};
