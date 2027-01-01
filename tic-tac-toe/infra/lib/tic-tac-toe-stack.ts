import * as path from 'path';
import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  StackProps,
  aws_apigatewayv2 as apigwv2,
  aws_apigatewayv2_integrations as integrations,
  aws_dynamodb as dynamodb,
  aws_lambda as lambda,
  aws_lambda_nodejs as lambdaNodejs,
} from 'aws-cdk-lib';
import { Construct } from 'constructs';

export interface TicTacToeStackProps extends StackProps {
  /** Origins allowed to call the API (browser CORS). */
  readonly allowedOrigins?: string[];
}

export class TicTacToeStack extends Stack {
  constructor(scope: Construct, id: string, props?: TicTacToeStackProps) {
    super(scope, id, props);

    const allowedOrigins = props?.allowedOrigins ?? ['http://localhost:5173'];

    // Single table for game results and the game-id counter.
    // PAY_PER_REQUEST: no capacity planning, no cost while idle.
    const table = new dynamodb.Table(this, 'GamesTable', {
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'id', type: dynamodb.AttributeType.NUMBER },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.RETAIN, // keep game data if the stack is deleted
    });

    const gameApi = new lambdaNodejs.NodejsFunction(this, 'GameApi', {
      description: 'Tic-tac-toe game API (Express app backed by DynamoDB)',
      entry: path.join(__dirname, '..', '..', 'server', 'lambda.js'),
      // Allow the bundle entry to live outside infra/ (in ../server).
      projectRoot: path.join(__dirname, '..', '..'),
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      memorySize: 256,
      timeout: Duration.seconds(10),
      environment: {
        TABLE_NAME: table.tableName,
      },
      bundling: {
        // Provided by the Lambda Node.js runtime; keeps the bundle small.
        externalModules: ['@aws-sdk/client-dynamodb', '@aws-sdk/lib-dynamodb'],
      },
    });

    table.grantReadWriteData(gameApi);

    const integration = new integrations.HttpLambdaIntegration('GameApiIntegration', gameApi);

    const api = new apigwv2.HttpApi(this, 'GameHttpApi', {
      apiName: 'tic-tac-toe-api',
      // Catch-all integration so unknown paths keep the Express app's
      // `{ error: 'Not found' }` 404 instead of API Gateway's default message.
      defaultIntegration: integration,
      corsPreflight: {
        allowOrigins: [...allowedOrigins],
        allowMethods: [apigwv2.CorsHttpMethod.GET, apigwv2.CorsHttpMethod.POST, apigwv2.CorsHttpMethod.OPTIONS],
        allowHeaders: ['content-type'],
      },
    });

    for (const [routePath, method] of [
      ['/api/games', apigwv2.HttpMethod.POST],
      ['/api/games', apigwv2.HttpMethod.GET],
      ['/api/games/{id}', apigwv2.HttpMethod.GET],
      ['/api/leaderboard', apigwv2.HttpMethod.GET],
    ] as const) {
      api.addRoutes({ path: routePath, methods: [method], integration });
    }

    new CfnOutput(this, 'ApiUrl', {
      description: 'Base URL of the deployed game API',
      value: api.url ?? '',
    });
  }
}
