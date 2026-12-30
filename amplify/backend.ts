import { fileURLToPath } from 'node:url';
import { defineBackend } from '@aws-amplify/backend';
import { Duration } from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { CorsHttpMethod, HttpApi, HttpMethod } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { HttpUserPoolAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import { auth } from './auth/resource';

const backend = defineBackend({ auth });
const stack = backend.createStack('files');

const bucket = new s3.Bucket(stack, 'Files', {
  versioned: true,
  enforceSSL: true,
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
  cors: [{ allowedOrigins: ['*'], allowedHeaders: ['*'],
    allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT] }],
});

const fn = new NodejsFunction(stack, 'FilesFn', {
  entry: fileURLToPath(new URL('./functions/files.ts', import.meta.url)),
  runtime: Runtime.NODEJS_22_X,
  timeout: Duration.seconds(15),
  environment: { BUCKET: bucket.bucketName },
  bundling: { externalModules: [] },
});
bucket.grantReadWrite(fn);
bucket.grantDelete(fn);
fn.addToRolePolicy(new PolicyStatement({
  actions: ['s3:ListBucketVersions'], resources: [bucket.bucketArn],
}));
fn.addToRolePolicy(new PolicyStatement({
  actions: ['s3:GetObjectVersion'], resources: [bucket.arnForObjects('*')],
}));

const api = new HttpApi(stack, 'Api', {
  corsPreflight: { allowOrigins: ['*'], allowMethods: [CorsHttpMethod.POST],
    allowHeaders: ['authorization', 'content-type'] },
});
api.addRoutes({
  path: '/files',
  methods: [HttpMethod.POST],
  integration: new HttpLambdaIntegration('FilesIntegration', fn),
  authorizer: new HttpUserPoolAuthorizer('Auth', backend.auth.resources.userPool, {
    userPoolClients: [backend.auth.resources.userPoolClient],
  }),
});

api.addRoutes({
  path: '/share',
  methods: [HttpMethod.GET],
  integration: new HttpLambdaIntegration('ShareIntegration', fn),
});

backend.addOutput({ custom: { apiUrl: api.apiEndpoint } });