const CHUNK_SIZE = 6 * 1024 * 1024;

export async function uploadAffiliateVideoChunks(file, signed, onProgress) {
    const uploadId = crypto.randomUUID();
    for (let start = 0; start < file.size; start += CHUNK_SIZE) {
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const data = new FormData();
        data.append('file', file.slice(start, end), file.name);
        Object.entries(signed.params).forEach(([key, value]) => data.append(key, String(value)));
        data.append('api_key', signed.apiKey);
        data.append('signature', signed.signature);
        const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/video/upload`, {
            method: 'POST',
            headers: { 'X-Unique-Upload-Id': uploadId, 'Content-Range': `bytes ${start}-${end - 1}/${file.size}` },
            body: data,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error?.message || 'Cloudinary upload failed.');
        if (end === file.size && result.done === false) throw new Error('Cloudinary did not finish the upload.');
        onProgress(Math.round(end * 100 / file.size));
    }
}
