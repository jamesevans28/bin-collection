/**
 * Seed the database with sample street collection data
 *
 * This data is for demonstration/testing purposes.
 * Real data should be crowdsourced from users.
 */

import { initDatabase, getDatabase, generateId } from "./database.js";

interface SeedStreet {
  streetName: string;
  suburb: string;
  postcode: string;
  state: string;
  collectionDay: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";
  week1Bins: string[];
  week2Bins: string[];
}

// Sample data - streets from various Melbourne suburbs
const SEED_DATA: SeedStreet[] = [
  // Bentleigh area
  {
    streetName: "Centre Road",
    suburb: "Bentleigh",
    postcode: "3204",
    state: "VIC",
    collectionDay: "tuesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Jasper Road",
    suburb: "Bentleigh",
    postcode: "3204",
    state: "VIC",
    collectionDay: "tuesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Nicholson Street",
    suburb: "Bentleigh",
    postcode: "3204",
    state: "VIC",
    collectionDay: "tuesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "East Boundary Road",
    suburb: "Bentleigh East",
    postcode: "3165",
    state: "VIC",
    collectionDay: "wednesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Centre Road",
    suburb: "Bentleigh East",
    postcode: "3165",
    state: "VIC",
    collectionDay: "wednesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },

  // Carnegie area
  {
    streetName: "Koornang Road",
    suburb: "Carnegie",
    postcode: "3163",
    state: "VIC",
    collectionDay: "thursday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Neerim Road",
    suburb: "Carnegie",
    postcode: "3163",
    state: "VIC",
    collectionDay: "thursday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Truganini Road",
    suburb: "Carnegie",
    postcode: "3163",
    state: "VIC",
    collectionDay: "thursday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },

  // Caulfield area
  {
    streetName: "Hawthorn Road",
    suburb: "Caulfield",
    postcode: "3162",
    state: "VIC",
    collectionDay: "monday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Inkerman Road",
    suburb: "Caulfield",
    postcode: "3162",
    state: "VIC",
    collectionDay: "monday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Derby Road",
    suburb: "Caulfield East",
    postcode: "3145",
    state: "VIC",
    collectionDay: "monday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Normanby Road",
    suburb: "Caulfield North",
    postcode: "3161",
    state: "VIC",
    collectionDay: "monday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Balaclava Road",
    suburb: "Caulfield South",
    postcode: "3162",
    state: "VIC",
    collectionDay: "monday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },

  // Elsternwick/Brighton area
  {
    streetName: "Glen Eira Road",
    suburb: "Elsternwick",
    postcode: "3185",
    state: "VIC",
    collectionDay: "friday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Glen Huntly Road",
    suburb: "Elsternwick",
    postcode: "3185",
    state: "VIC",
    collectionDay: "friday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "New Street",
    suburb: "Brighton",
    postcode: "3186",
    state: "VIC",
    collectionDay: "friday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },

  // Glen Huntly / Ormond area
  {
    streetName: "Glen Huntly Road",
    suburb: "Glen Huntly",
    postcode: "3163",
    state: "VIC",
    collectionDay: "thursday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Neerim Road",
    suburb: "Glen Huntly",
    postcode: "3163",
    state: "VIC",
    collectionDay: "thursday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "North Road",
    suburb: "Ormond",
    postcode: "3204",
    state: "VIC",
    collectionDay: "tuesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Wheatley Road",
    suburb: "Ormond",
    postcode: "3204",
    state: "VIC",
    collectionDay: "tuesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },

  // McKinnon / Murrumbeena area
  {
    streetName: "McKinnon Road",
    suburb: "McKinnon",
    postcode: "3204",
    state: "VIC",
    collectionDay: "wednesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Tucker Road",
    suburb: "McKinnon",
    postcode: "3204",
    state: "VIC",
    collectionDay: "wednesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Murrumbeena Road",
    suburb: "Murrumbeena",
    postcode: "3163",
    state: "VIC",
    collectionDay: "wednesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Dandenong Road",
    suburb: "Murrumbeena",
    postcode: "3163",
    state: "VIC",
    collectionDay: "wednesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },

  // Sydney suburbs - example with Garden Waste
  {
    streetName: "George Street",
    suburb: "Sydney",
    postcode: "2000",
    state: "NSW",
    collectionDay: "monday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Pitt Street",
    suburb: "Sydney",
    postcode: "2000",
    state: "NSW",
    collectionDay: "monday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "King Street",
    suburb: "Newtown",
    postcode: "2042",
    state: "NSW",
    collectionDay: "tuesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Enmore Road",
    suburb: "Enmore",
    postcode: "2042",
    state: "NSW",
    collectionDay: "tuesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },

  // Brisbane suburbs
  {
    streetName: "Queen Street",
    suburb: "Brisbane City",
    postcode: "4000",
    state: "QLD",
    collectionDay: "wednesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Adelaide Street",
    suburb: "Brisbane City",
    postcode: "4000",
    state: "QLD",
    collectionDay: "wednesday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
  {
    streetName: "Boundary Street",
    suburb: "West End",
    postcode: "4101",
    state: "QLD",
    collectionDay: "thursday",
    week1Bins: ["garbage", "recycling"],
    week2Bins: ["garbage", "green-waste"],
  },
];

async function seed() {
  console.log("🌱 Starting database seed...\n");

  initDatabase();
  const db = getDatabase();

  // Check if we already have data
  const existingCount = (
    db.prepare("SELECT COUNT(*) as count FROM street_collections").get() as { count: number }
  ).count;

  if (existingCount > 0) {
    console.log(`ℹ️  Database already has ${existingCount} street records.`);
    console.log("   To re-seed, delete the database file first.\n");
    return;
  }

  const insertStmt = db.prepare(`
    INSERT INTO street_collections (
      id, street_name, suburb, postcode, state, street_side, 
      collection_day, week_1_bins, week_2_bins, verification_count, 
      created_by
    ) VALUES (?, ?, ?, ?, ?, 'all', ?, ?, ?, 5, 'seed-data')
  `);

  let inserted = 0;

  for (const street of SEED_DATA) {
    const id = generateId();

    try {
      insertStmt.run(
        id,
        street.streetName,
        street.suburb,
        street.postcode,
        street.state,
        street.collectionDay,
        JSON.stringify(street.week1Bins),
        JSON.stringify(street.week2Bins)
      );
      inserted++;
      console.log(`  ✓ ${street.streetName}, ${street.suburb} ${street.state}`);
    } catch (error: any) {
      if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
        console.log(`  ⚠ Skipping duplicate: ${street.streetName}, ${street.suburb}`);
      } else {
        console.error(`  ✗ Error inserting ${street.streetName}:`, error.message);
      }
    }
  }

  console.log(`\n✅ Seed complete! Inserted ${inserted} street records.`);

  // Show stats
  const stats = db
    .prepare(
      `
    SELECT 
      COUNT(*) as total_streets,
      COUNT(DISTINCT suburb) as total_suburbs,
      COUNT(DISTINCT state) as total_states
    FROM street_collections
  `
    )
    .get() as { total_streets: number; total_suburbs: number; total_states: number };

  console.log(`\n📊 Database stats:`);
  console.log(`   Total streets: ${stats.total_streets}`);
  console.log(`   Total suburbs: ${stats.total_suburbs}`);
  console.log(`   Total states: ${stats.total_states}`);
}

seed().catch(console.error);
