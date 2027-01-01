// DynamoDB-backed store for the Lambda deployment.
// Table layout: partition key `pk` (S) + sort key `id` (N).
//   Game items:   pk = 'GAME', id = numeric game id
//   Counter item: pk = 'META', id = 0, attr `gameId` = last issued id
// The AWS SDK v3 clients are provided by the Lambda Node.js runtime and are
// marked as external modules when CDK bundles the function with esbuild.
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} = require('@aws-sdk/lib-dynamodb');

function createDynamoStore(tableName) {
  const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));

  function stripKey(item) {
    const { pk, ...rest } = item;
    return rest;
  }

  async function nextId() {
    const { Attributes } = await doc.send(
      new UpdateCommand({
        TableName: tableName,
        Key: { pk: 'META', id: 0 },
        UpdateExpression: 'SET gameId = if_not_exists(gameId, :zero) + :one)',
        ExpressionAttributeValues: { ':zero': 0, ':one': 1 },
        ReturnValues: 'UPDATED_NEW',
      })
    );
    return Attributes.gameId;
  }

  return {
    async createGame({ outcome, moves }) {
      const id = await nextId();
      const game = {
        id,
        outcome,
        players: ['X', 'O'],
        moves,
        timestamp: new Date().toISOString(),
      };
      await doc.send(
        new PutCommand({
          TableName: tableName,
          Item: { pk: 'GAME', id, ...game },
        })
      );
      return game;
    },

    async listGames() {
      const { Items } = await doc.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: 'pk = :games',
          ExpressionAttributeValues: { ':games': 'GAME' },
        })
      );
      return Items.map(stripKey).reverse(); // Query sorts by id ascending
    },

    async getGame(id) {
      const { Item } = await doc.send(
        new GetCommand({ TableName: tableName, Key: { pk: 'GAME', id } })
      );
      return Item ? stripKey(Item) : null;
    },

    async listOutcomes() {
      const { Items } = await doc.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: 'pk = :games',
          ProjectionExpression: 'outcome',
          ExpressionAttributeValues: { ':games': 'GAME' },
        })
      );
      return Items.map((item) => item.outcome);
    },
  };
}

module.exports = { createDynamoStore };
