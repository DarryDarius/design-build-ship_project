import OpenAI from 'openai';
import { createHandler, DEFAULT_MODEL } from './_lib/compare.js';

let client;

export default createHandler({
  model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
  getClient() {
    if (!process.env.OPENAI_API_KEY) return null;
    client ??= new OpenAI();
    return client;
  },
});
