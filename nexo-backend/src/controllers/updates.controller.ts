import { Request, Response } from 'express';
import { Readable } from 'node:stream';
import { UpdatesService } from '../services/updates.service';

export class UpdatesController {
    public static async getManifest(
        req: Request<{ target: string; arch: string; currentVersion: string }>,
        res: Response
    ) {
        const { target, arch, currentVersion } = req.params;
        const manifest = await UpdatesService.getLatestManifest(target, arch, currentVersion);

        if (!manifest) {
            res.status(204).send();
            return;
        }

        res.status(200).json(manifest);
    }

    public static async downloadAsset(
        req: Request<{ tag: string; assetName: string }>,
        res: Response
    ) {
        const { tag, assetName } = req.params;
        const assetResponse = await UpdatesService.getAssetResponse(tag, assetName);

        if (!assetResponse) {
            res.status(404).json({ error: 'Asset not found' });
            return;
        }

        if (!assetResponse.body) {
            res.status(500).json({ error: "Internal Server Error" });
            return;
        }

        // Strip anything outside a safe filename charset before it reaches
        // the Content-Disposition header (header/response splitting guard).
        const safeAssetName = assetName.replace(/[^A-Za-z0-9._-]/g, '_');

        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${safeAssetName}"`);

        Readable.fromWeb(assetResponse.body as import('node:stream/web').ReadableStream).pipe(res);
    }
}
