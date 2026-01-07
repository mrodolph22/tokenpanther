
import express from 'express';
import cors from 'cors';
import { config } from './config';
import transfersRouter from './routes/transfers';
import { ethers } from 'ethers';

// --- Ethers.js JSON-RPC Logging ---
// This hook will log all outgoing requests and their corresponding responses
// made by the ethers.js JsonRpcProvider. This is useful for debugging
// interactions with blockchain nodes like Alchemy.
console.log('[EtherScout] Configuring ethers.js JSON-RPC logging...');
ethers.FetchRequest.setLogFunc((req, res) => {
  const body = req.body ? new TextDecoder().decode(req.body) : '(no body)';
  
  const logPrefix = `[RPC | ${new Date().toISOString()}]`;

  console.log('--------------------------------------------------------------------------------');
  console.log(`${logPrefix} ==> Request`);
  console.log(`  URL:    ${req.url}`);
  console.log(`  METHOD: ${req.method}`);
  console.log(`  BODY:   ${body}`);
  console.log('---');

  if (res instanceof Error) {
    console.error(`${logPrefix} <== Error`);
    console.error(`  MESSAGE: ${res.message}`);
  } else {
    const responseBody = res.body ? new TextDecoder().decode(res.body) : '(no body)';
    console.log(`${logPrefix} <== Response`);
    console.log(`  STATUS: ${res.statusCode}`);
    console.log(`  BODY:   ${responseBody}`);
  }
  console.log('--------------------------------------------------------------------------------');
});
// --- End of Logging Configuration ---


const app = express();

app.use(cors());
app.use(express.json());

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Main API routes
app.use('/api/transfers', transfersRouter);


app.listen(config.PORT, () => {
  console.log(`Server is running on http://localhost:${config.PORT}`);
});
