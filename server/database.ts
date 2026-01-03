import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
  DeleteCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import { v4 as uuidv4 } from "uuid";

// DynamoDB client configuration
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "ap-southeast-2",
  ...(process.env.DYNAMODB_ENDPOINT && {
    endpoint: process.env.DYNAMODB_ENDPOINT, // For local development with DynamoDB Local
  }),
});

// Document client for easier operations
export const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
    convertEmptyValues: true,
  },
});

// Table names (configurable via environment)
export const TABLES = {
  STREET_COLLECTIONS: process.env.TABLE_STREET_COLLECTIONS || "bin-reminder-street-collections",
  SUBSCRIPTIONS: process.env.TABLE_SUBSCRIPTIONS || "bin-reminder-subscriptions",
  VERIFICATIONS: process.env.TABLE_VERIFICATIONS || "bin-reminder-verifications",
  FEEDBACK: process.env.TABLE_FEEDBACK || "bin-reminder-feedback",
};

// Helper to generate unique IDs
export function generateId(): string {
  return uuidv4();
}

// Helper to determine street side from house number
export function getStreetSide(houseNumber: string): "odd" | "even" {
  const num = parseInt(houseNumber, 10);
  if (isNaN(num)) return "odd"; // default to odd if can't parse
  return num % 2 === 0 ? "even" : "odd";
}

// Helper to parse house number (handles "12A", "12/14", etc)
export function parseHouseNumber(houseNumber: string): number {
  // Extract the first number from the string
  const match = houseNumber.match(/\d+/);
  if (!match) return 0;
  return parseInt(match[0], 10);
}

// Create composite partition key for street collections
export function createStreetKey(streetName: string, suburb: string, postcode: string): string {
  return `${streetName.toLowerCase()}#${suburb.toLowerCase()}#${postcode}`;
}

// Create range key for side/number matching
export function createRangeKey(streetSide: string, rangeStart?: number, rangeEnd?: number): string {
  const start = rangeStart ?? 0;
  const end = rangeEnd ?? 999999;
  return `${streetSide}#${start.toString().padStart(6, "0")}#${end.toString().padStart(6, "0")}`;
}

// Initialize database (verify table access - tables should be created via CloudFormation/Terraform)
export async function initDatabase(): Promise<void> {
  console.log("DynamoDB client initialized");
  console.log(`Using tables: ${Object.values(TABLES).join(", ")}`);

  // Optionally verify table access
  try {
    // Just try a simple scan to verify connection
    await docClient.send(
      new ScanCommand({
        TableName: TABLES.STREET_COLLECTIONS,
        Limit: 1,
      })
    );
    console.log("DynamoDB connection verified");
  } catch (error) {
    console.warn(
      "Note: Could not verify DynamoDB tables. Make sure tables exist and credentials are configured."
    );
    // Don't throw - tables might not exist in local dev
  }
}

// Close database (no-op for DynamoDB)
export function closeDatabase(): void {
  // DynamoDB client doesn't need explicit closing
  console.log("DynamoDB client cleanup complete");
}

// Export commands for direct use when needed
export { GetCommand, PutCommand, QueryCommand, UpdateCommand, DeleteCommand, ScanCommand };
