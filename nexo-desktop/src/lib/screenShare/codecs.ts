import type { ScreenCodec } from './presets';

// Preference order per codec choice. Anything not listed (retransmission/FEC
// codecs like rtx/red/ulpfec/flexfec, or a codec outside this list) ranks
// last and keeps its original relative order (stable sort).
const PRIMARY: Record<ScreenCodec, string[]> = {
    h264: ['video/h264', 'video/vp9', 'video/vp8'],
    av1: ['video/av1', 'video/vp9', 'video/h264', 'video/vp8'],
    vp9: ['video/vp9', 'video/h264', 'video/vp8'],
    auto: ['video/vp9', 'video/h264', 'video/vp8'],
};

// Pure reordering of RTCRtpCodec entries by preference, without ever
// dropping an entry.
function orderScreenCodecs(available: RTCRtpCodec[], choice: ScreenCodec): RTCRtpCodec[] {
    const primary = PRIMARY[choice];
    const rank = (c: RTCRtpCodec) => {
        const idx = primary.indexOf(c.mimeType.toLowerCase());
        return idx < 0 ? 99 : idx;
    };
    return [...available].sort((a, b) => rank(a) - rank(b));
}

// Applies codec ordering to a transceiver. Never throws: a failure here must
// never break connection setup, it just means codec preference falls back to
// the browser's default order.
export function applyScreenCodecPreferences(
    transceiver: RTCRtpTransceiver,
    choice: ScreenCodec,
    side: 'send' | 'recv'
): void {
    try {
        const capabilities =
            side === 'send'
                ? RTCRtpSender.getCapabilities('video')?.codecs ?? []
                : RTCRtpReceiver.getCapabilities('video')?.codecs ?? [];
        const ordered = orderScreenCodecs(capabilities, choice);
        if (ordered.length) transceiver.setCodecPreferences(ordered);
    } catch (err) {
        console.warn('[screenShare] setCodecPreferences failed', err);
    }
}

export async function detectAv1HardwareEncode(
    width: number,
    height: number,
    fps: number,
    bitrateKbps: number
): Promise<boolean> {
    if (!('mediaCapabilities' in navigator)) return false;
    try {
        const info = await navigator.mediaCapabilities.encodingInfo({
            type: 'webrtc',
            video: {
                contentType: 'video/av1',
                width,
                height,
                framerate: fps,
                bitrate: bitrateKbps * 1000,
            },
        } as unknown as MediaEncodingConfiguration);
        return !!(info.supported && info.powerEfficient);
    } catch {
        return false;
    }
}
