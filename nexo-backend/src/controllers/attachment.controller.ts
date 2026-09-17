import { Request, Response } from 'express';
import { validateFile } from '../lib/attachments';
import { requireUserId, badGateway, serviceUnavailable } from '../lib/errors';

export class AttachmentController {
    // POST /api/attachments/presign
    // Validates the file and asks the upload worker for a one-time upload URL
    // using a shared secret the client never sees. Rate-limited per user via
    // presignLimiter on the route.
    public static async presign(req: Request, res: Response): Promise<void> {
        const userId = requireUserId(req);

        const workerUrl = process.env.UPLOAD_WORKER_URL?.trim().replace(/\/+$/, '');
        const workerSecret = process.env.UPLOAD_WORKER_SECRET;
        if (!workerUrl || !workerSecret) {
            throw serviceUnavailable('Uploads are not configured');
        }

        const { fileName, fileSize, mimeType } = req.body ?? {};
        const validation = validateFile(fileName, fileSize, mimeType);
        if (!validation.valid) {
            res.status(400).json({ error: validation.error });
            return;
        }

        let status: number;
        let text: string;
        try {
            const workerResponse = await globalThis.fetch(`${workerUrl}/api/upload/presign`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${workerSecret}`,
                },
                body: JSON.stringify({ userId, fileName, fileSize, mimeType }),
            });
            status = workerResponse.status;
            text = await workerResponse.text();
        } catch (error) {
            console.error('[AttachmentController - presign Error]', error);
            throw badGateway('Upload worker unavailable');
        }

        let payload: unknown;
        try {
            payload = text ? JSON.parse(text) : {};
        } catch {
            payload = { error: 'Upload worker returned an invalid response' };
        }

        res.status(status).json(payload);
    }
}
