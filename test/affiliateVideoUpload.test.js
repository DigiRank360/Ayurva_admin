import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadAffiliateVideoChunks } from '../src/lib/affiliateVideoUpload.js';

const signed = { cloudName: 'example', apiKey: 'key', signature: 'signature',
    params: { timestamp: 100, public_id: 'ayurvapro/affiliate-videos/id', overwrite: false } };

test('uploads large videos in ordered chunks with the same signed parameters', async (t) => {
    const requests = [];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        requests.push({ url, options });
        return { ok: true, json: async () => ({ done: requests.length === 2 }) };
    });
    const file = new File([new Uint8Array(7 * 1024 * 1024)], 'video.mp4', { type: 'video/mp4' });
    const progress = [];
    await uploadAffiliateVideoChunks(file, signed, (value) => progress.push(value));
    assert.equal(requests.length, 2);
    assert.equal(requests[0].url, 'https://api.cloudinary.com/v1_1/example/video/upload');
    assert.equal(requests[0].options.headers['Content-Range'], 'bytes 0-6291455/7340032');
    assert.equal(requests[1].options.headers['Content-Range'], 'bytes 6291456-7340031/7340032');
    assert.equal(requests[0].options.headers['X-Unique-Upload-Id'], requests[1].options.headers['X-Unique-Upload-Id']);
    assert.equal(requests[0].options.body.get('overwrite'), 'false');
    assert.equal(requests[1].options.body.get('signature'), signed.signature);
    assert.deepEqual(progress, [86, 100]);
});

test('surfaces Cloudinary signature errors and does not report completion', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => ({
        ok: false, json: async () => ({ error: { message: 'Invalid Signature' } }),
    }));
    const file = new File(['video'], 'video.mp4');
    const progress = [];
    await assert.rejects(uploadAffiliateVideoChunks(file, signed, (value) => progress.push(value)), /Invalid Signature/);
    assert.deepEqual(progress, []);
});
