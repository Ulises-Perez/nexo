import { Router } from 'express';

const router = Router();

// Endpoint: GET /api/ping
router.get('/', (_req, res) => res.json({
    message: 'Pong!',
    timestamp: new Date().toISOString(),
    status: 'Nexo Backend is up and running.',
}));

export default router;
