import { Router } from 'express';
import { getRecentTransfers } from '../services/transfersService';
import { z } from 'zod';

const router = Router();

const transferQuerySchema = z.object({
  chain: z.enum(['eth', 'base']),
  tokenAddress: z.string().regex(/^(0x)?[0-9a-f]{40}$/i, "Invalid token address format"),
  walletAddress: z.string().regex(/^(0x)?[0-9a-f]{40}$/i, "Invalid wallet address format").optional().or(z.literal('')),
  limit: z.coerce.number().int().min(1).max(250).optional(),
});

const apiUrlsSchema = z.object({
    ethHttpUrl: z.string().url("Invalid Ethereum HTTP URL"),
    baseHttpUrl: z.string().url("Invalid Base HTTP URL"),
    ankrEthHttpUrl: z.string().url().optional(),
    ankrBaseHttpUrl: z.string().url().optional(),
});

const requestBodySchema = z.object({
    query: transferQuerySchema,
    apiUrls: apiUrlsSchema,
});


router.post('/', async (req, res) => {
  try {
    const { query, apiUrls } = requestBodySchema.parse(req.body);

    const finalQuery = {
      ...query,
      limit: query.limit || 25,
      walletAddress: query.walletAddress || undefined, // Ensure empty string becomes undefined
    };

    const transfers = await getRecentTransfers(finalQuery, apiUrls);
    res.json(transfers);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request body', details: error.errors });
    }
    console.error('Failed to fetch transfers:', error);
    // Ensure we don't leak sensitive error details
    const message = error instanceof Error ? error.message : 'An internal server error occurred.';
    res.status(500).json({ error: message.includes('RPC URL') ? 'Invalid RPC URL provided.' : 'An internal server error occurred.' });
  }
});

export default router;