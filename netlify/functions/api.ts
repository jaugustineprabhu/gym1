import type { HandlerContext, HandlerEvent, HandlerResponse } from '@netlify/functions';
import serverless from 'serverless-http';
import { createExpressApp } from '../../server/app.ts';
import { flushMongoSync } from '../../server/db/store.ts';

// Reuse Express app & serverless adapter across warm Netlify Function invocations
const app = createExpressApp();
const serverlessHandler = serverless(app, {
  binary: ['text/csv', 'application/pdf', 'application/octet-stream'],
});

export const handler = async (
  event: HandlerEvent,
  context: HandlerContext
): Promise<HandlerResponse> => {
  // Reuse cached MongoDB connections across warm starts without hanging Lambda shutdown
  context.callbackWaitsForEmptyEventLoop = false;

  const response = (await serverlessHandler(event, context)) as HandlerResponse;
  await flushMongoSync();
  return response;
};
