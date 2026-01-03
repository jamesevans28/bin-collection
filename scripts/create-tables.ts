import { DynamoDBClient, CreateTableCommand, DescribeTableCommand } from "@aws-sdk/client-dynamodb";
import dotenv from "dotenv";

dotenv.config();

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "ap-southeast-2",
  ...(process.env.DYNAMODB_ENDPOINT && {
    endpoint: process.env.DYNAMODB_ENDPOINT,
  }),
});

const tables = [
  {
    TableName: process.env.TABLE_STREET_COLLECTIONS || "bin-reminder-street-collections",
    KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
    AttributeDefinitions: [
      { AttributeName: "id", AttributeType: "S" },
      { AttributeName: "gsi1pk", AttributeType: "S" },
      { AttributeName: "gsi1sk", AttributeType: "S" },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: "gsi1",
        KeySchema: [
          { AttributeName: "gsi1pk", KeyType: "HASH" },
          { AttributeName: "gsi1sk", KeyType: "RANGE" },
        ],
        Projection: { ProjectionType: "ALL" },
        ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
      },
    ],
    ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
  },
  {
    TableName: process.env.TABLE_SUBSCRIPTIONS || "bin-reminder-subscriptions",
    KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
    AttributeDefinitions: [
      { AttributeName: "id", AttributeType: "S" },
      { AttributeName: "streetCollectionId", AttributeType: "S" },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: "streetCollectionIndex",
        KeySchema: [{ AttributeName: "streetCollectionId", KeyType: "HASH" }],
        Projection: { ProjectionType: "ALL" },
        ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
      },
    ],
    ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
  },
  {
    TableName: process.env.TABLE_VERIFICATIONS || "bin-reminder-verifications",
    KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
    AttributeDefinitions: [
      { AttributeName: "id", AttributeType: "S" },
      { AttributeName: "streetCollectionId", AttributeType: "S" },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: "streetCollectionIndex",
        KeySchema: [{ AttributeName: "streetCollectionId", KeyType: "HASH" }],
        Projection: { ProjectionType: "ALL" },
        ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
      },
    ],
    ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
  },
  {
    TableName: process.env.TABLE_FEEDBACK || "bin-reminder-feedback",
    KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
    AttributeDefinitions: [{ AttributeName: "id", AttributeType: "S" }],
    ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
  },
];

async function tableExists(tableName: string): Promise<boolean> {
  try {
    await client.send(new DescribeTableCommand({ TableName: tableName }));
    return true;
  } catch (error: any) {
    if (error.name === "ResourceNotFoundException") {
      return false;
    }
    throw error;
  }
}

async function createTables() {
  console.log("Creating DynamoDB tables...\n");

  for (const tableConfig of tables) {
    const exists = await tableExists(tableConfig.TableName);

    if (exists) {
      console.log(`✓ Table "${tableConfig.TableName}" already exists`);
      continue;
    }

    try {
      await client.send(new CreateTableCommand(tableConfig as any));
      console.log(`✓ Created table "${tableConfig.TableName}"`);
    } catch (error: any) {
      console.error(`✗ Failed to create table "${tableConfig.TableName}":`, error.message);
    }
  }

  console.log("\nDone! Tables are being created. They may take a moment to become active.");
}

createTables().catch(console.error);
