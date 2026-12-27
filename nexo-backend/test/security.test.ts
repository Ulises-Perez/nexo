// Integration tests for access control around messages and attachments.
// They need a disposable, already-migrated PostgreSQL database:
//   TEST_DATABASE_URL=postgresql://... npm test
// DATABASE_URL is never used, so the suite cannot touch a real database by accident.

import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import { io as connect, Socket } from 'socket.io-client';

const testDb = process.env.TEST_DATABASE_URL;
if (!testDb) throw new Error('Set TEST_DATABASE_URL to a disposable database');

const CDN = 'https://cdn.test';
const purged: string[] = [];
const sockets: Socket[] = [];
let worker: http.Server;
let server: http.Server;
let base: string;
let closeAll: () => Promise<void>;
let db: typeof import('../src/db/prisma').prisma;
let sign: (userId: string) => string;

const listen = (s: http.Server) =>
    new Promise<number>((resolve) => s.listen(0, () => resolve((s.address() as AddressInfo).port)));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

before(async () => {
    worker = http.createServer((req, res) => {
        let body = '';
        req.on('data', (d) => (body += d)).on('end', () => {
            purged.push(...JSON.parse(body).keys);
            res.end('{}');
        });
    });
    Object.assign(process.env, {
        DATABASE_URL: testDb,
        JWT_SECRET: 'test-secret',
        ATTACHMENT_CDN_URL: CDN,
        UPLOAD_WORKER_URL: `http://localhost:${await listen(worker)}`,
        UPLOAD_WORKER_SECRET: 'test',
    });

    // Imported after the environment is set: config is read at load time.
    const { default: app } = await import('../src/app');
    const { Server } = await import('socket.io');
    const { setupSockets } = await import('../src/sockets/index');
    const { setIO } = await import('../src/sockets/io');
    const jwt = (await import('jsonwebtoken')).default;
    db = (await import('../src/db/prisma')).prisma;
    sign = (userId) => jwt.sign({ userId }, 'test-secret');

    server = http.createServer(app);
    const io = new Server(server);
    setIO(io);
    setupSockets(io);
    base = `http://localhost:${await listen(server)}`;
    closeAll = async () => {
        await io.close();
        worker.close();
        await db.$disconnect();
    };
});

beforeEach(() => { purged.length = 0; });

after(async () => {
    sockets.forEach((s) => s.disconnect());
    await closeAll();
});

async function setup() {
    const makeUser = async () => {
        const name = `u_${randomUUID().slice(0, 8)}`;
        const user = await db.user.create({ data: { username: name, email: `${name}@test.dev`, passwordHash: 'x' } });
        const socket = connect(base, { auth: { token: sign(user.id) }, transports: ['websocket'], forceNew: true });
        sockets.push(socket);
        await new Promise<void>((resolve) => socket.once('my_status', () => resolve()));
        return { id: user.id, socket };
    };
    const [owner, member] = await Promise.all([makeUser(), makeUser()]);
    const community = await db.community.create({
        data: {
            name: 'test', ownerId: owner.id,
            members: { create: [{ userId: owner.id }, { userId: member.id }] },
            categories: { create: { name: 'c', channels: { create: { name: 'general' } } } },
        },
        include: { categories: { include: { channels: true } } },
    });
    const channelId = community.categories[0].channels[0].id;
    for (const u of [owner, member]) u.socket.emit('join_channel', channelId);
    await wait(200);

    const send = (u: { socket: Socket }, content: string, attachments: unknown[] = []) =>
        u.socket.timeout(5000).emitWithAck('send_message', { channelId, content, attachments });
    const leave = async () => {
        const res = await fetch(`${base}/api/communities/${community.id}/leave`, {
            method: 'DELETE', headers: { Authorization: `Bearer ${sign(member.id)}` },
        });
        assert.equal(res.status, 200);
    };
    return { owner, member, send, leave };
}

const newKey = () => `attachments/2026/12/${randomUUID()}.png`;
const file = (urlKey: string, objectKey: string | undefined = urlKey) => ({
    name: 'f.png', size: 10, mimeType: 'image/png', type: 'image', cdnUrl: `${CDN}/${urlKey}`, objectKey,
});

test("a user cannot attach, and so cannot delete, someone else's file", async () => {
    const { owner, member, send } = await setup();
    const key = newKey();
    const sent = await send(owner, 'mine', [file(key)]);
    assert.equal(sent.ok, true);

    assert.equal((await send(member, 'mismatched key', [file(newKey(), key)])).ok, false);
    assert.equal((await send(member, 'same url', [file(key)])).ok, false);

    const bannerKey = newKey();
    await db.user.update({ where: { id: owner.id }, data: { bannerUrl: `${CDN}/${bannerKey}` } });
    assert.equal((await send(member, 'banner', [file(bannerKey)])).ok, false);

    // The owner's own delete still purges the object.
    owner.socket.emit('delete_message', { messageId: sent.messageId });
    await wait(300);
    assert.deepEqual(purged, [key]);
});

test('a file still used by another message is kept until the last one is deleted', async () => {
    const { owner, send } = await setup();
    const key = newKey();
    const first = await send(owner, 'a', [file(key)]);
    const second = await send(owner, 'b', [file(key)]);

    owner.socket.emit('delete_message', { messageId: first.messageId });
    await wait(300);
    assert.deepEqual(purged, []);

    owner.socket.emit('delete_message', { messageId: second.messageId });
    await wait(300);
    assert.deepEqual(purged, [key]);
});

test('leaving a community stops realtime delivery', async () => {
    const { owner, member, send, leave } = await setup();
    const received: string[] = [];
    member.socket.on('new_message', (m: { content: string }) => received.push(m.content));

    await send(owner, 'before');
    await wait(200);
    await leave();
    await send(owner, 'after');
    await wait(200);
    assert.deepEqual(received, ['before']);
});

test('edits respect the length limit and current channel access', async () => {
    const { member, send, leave } = await setup();
    const { messageId } = await send(member, 'original');
    const edit = async (content: string) => {
        member.socket.emit('edit_message', { messageId, content });
        await wait(200);
        return (await db.message.findUniqueOrThrow({ where: { id: messageId } })).content;
    };

    assert.equal(await edit('x'.repeat(4001)), 'original');
    assert.equal(await edit('edited'), 'edited');
    await leave();
    assert.equal(await edit('after leaving'), 'edited');
});

test('edit and delete acknowledge success and refusal', async () => {
    const { owner, member, send } = await setup();
    const { messageId } = await send(owner, 'original');
    const ack = (u: { socket: Socket }, event: string, content?: string) =>
        u.socket.timeout(5000).emitWithAck(event, { messageId, content });

    // A member without moderation permissions cannot touch someone else's message.
    assert.equal((await ack(member, 'edit_message', 'hijack')).ok, false);
    assert.equal((await ack(member, 'delete_message')).ok, false);
    assert.equal((await ack(owner, 'edit_message', 'edited')).ok, true);
    assert.equal((await ack(owner, 'delete_message')).ok, true);
    assert.equal(await db.message.count({ where: { id: messageId } }), 0);
});

test('preloading a conversation does not mark it as read', async () => {
    const { owner, member } = await setup();
    const [userAId, userBId] = [owner.id, member.id].sort();
    const channel = await db.channel.create({
        data: { name: 'dm', type: 'dm', conversation: { create: { userAId, userBId } } },
    });
    const message = await db.message.create({ data: { channelId: channel.id, userId: owner.id, content: 'hola' } });
    const open = async (query: string) => {
        const res = await fetch(`${base}/api/channels/${channel.id}/messages${query}`, {
            headers: { Authorization: `Bearer ${sign(member.id)}` },
        });
        assert.equal(res.status, 200);
        await wait(200);
        return (await db.message.findUniqueOrThrow({ where: { id: message.id } })).readAt;
    };

    assert.equal(await open('?peek=1'), null);
    assert.notEqual(await open(''), null);
});
