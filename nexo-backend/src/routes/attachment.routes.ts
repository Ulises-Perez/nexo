import { Router } from 'express';
import { AttachmentController } from '../controllers/attachment.controller';
import { requireAuth } from '../middlewares/requireAuth';
import { presignLimiter } from '../config/rateLimit';

const router = Router();

// Endpoint: POST /api/attachments/presign
router.post('/presign', requireAuth, presignLimiter, AttachmentController.presign);

export default router;
