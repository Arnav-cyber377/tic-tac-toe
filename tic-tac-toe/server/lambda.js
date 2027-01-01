// Lambda entry point: the same Express app, backed by DynamoDB.
const serverlessExpress = require('@vendia/serverless-express');
const { buildApp } = require('./app');
const { createDynamoStore } = require('./store/dynamodb');

const store = createDynamoStore(process.env.TABLE_NAME);
const app = buildApp(store);

exports.handler = serverlessExpress({ app });
