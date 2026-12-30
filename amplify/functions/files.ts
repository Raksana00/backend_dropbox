import { S3Client, ListObjectsV2Command, ListObjectVersionsCommand, PutObjectCommand,
  GetObjectCommand, CopyObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({ requestChecksumCalculation: 'WHEN_REQUIRED' });
const Bucket = process.env.BUCKET!;
const reply = (statusCode: number, body: unknown) =>
  ({ statusCode, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

// AES key for share links, created once and kept outside every user's prefix
async function shareKey() {
  const Key = 'system/share.key';
  const read = async () => Buffer.from(await (await s3.send(new GetObjectCommand({ Bucket, Key }))).Body!.transformToString(), 'hex');
  try { return await read(); } catch (e: any) { if (e.name !== 'NoSuchKey') throw e; }
  try { await s3.send(new PutObjectCommand({ Bucket, Key, Body: randomBytes(32).toString('hex'), IfNoneMatch: '*' })); } catch {}
  return read();
}

async function openShare(token: string) {
  let data: { k: string; e: number };
  try {
    const raw = Buffer.from(token, 'base64url');
    const d = createDecipheriv('aes-256-gcm', await shareKey(), raw.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(raw.subarray(12, 28));
    data = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString());
  } catch { return reply(400, { message: 'Invalid link' }); }
  if (Date.now() > data.e) return reply(410, { message: 'This link has expired' });
  // Images, PDFs and media open in the browser, everything else is downloaded
  const type = data.k.toLowerCase().endsWith('.svg') ? undefined : typeOf(data.k);
  const url = await getSignedUrl(s3, new GetObjectCommand({ Bucket, Key: data.k,
    ResponseContentType: type,
    ResponseContentDisposition: `${type ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(data.k.split('/').pop()!)}` }), { expiresIn: 60 });
  return { statusCode: 302, headers: { location: url } };
}

const types: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', svg: 'image/svg+xml',
  pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8',
  csv: 'text/plain; charset=utf-8', mp4: 'video/mp4', mp3: 'audio/mpeg' };
const typeOf = (p: string): string | undefined => types[p.split('.').pop()!.toLowerCase()];
const valid = (p: string) => p.length <= 500 && p.split('/').every((s) => s && s !== '.' && s !== '..');

export const handler = async (event: any) => {
  try {
    if (event.requestContext.http.method === 'GET') return await openShare(event.queryStringParameters?.t ?? '');

    // The user id comes from the verified token, never from the request body
    const prefix = `users/${event.requestContext.authorizer.jwt.claims.sub}/`;
    const { action, name, versionId, dir = '', inline, hours } = JSON.parse(event.body || '{}');

    if (action === 'list') {
      if (dir && !valid(dir.replace(/\/$/, ''))) return reply(400, { message: 'Invalid folder' });
      const folders: string[] = [];
      const files: unknown[] = [];
      let token: string | undefined;
      do {
        const page = await s3.send(new ListObjectsV2Command({ Bucket, Prefix: prefix + dir, Delimiter: '/', ContinuationToken: token }));
        for (const p of page.CommonPrefixes ?? []) folders.push(p.Prefix!.slice(prefix.length));
        for (const o of page.Contents ?? [])
          if (o.Key !== prefix + dir)
            files.push({ path: o.Key!.slice(prefix.length), size: o.Size, modified: o.LastModified });
        token = page.NextContinuationToken;
      } while (token);
      return reply(200, { folders, files });
    }

    if (typeof name !== 'string' || !valid(name)) return reply(400, { message: 'Invalid name' });
    const Key = prefix + name;

    switch (action) {
      case 'upload':
        return reply(200, { url: await getSignedUrl(s3, new PutObjectCommand({ Bucket, Key }), { expiresIn: 300 }) });
      case 'download':
        return reply(200, { url: await getSignedUrl(s3, new GetObjectCommand({
          Bucket, Key, VersionId: versionId,
          ResponseContentDisposition: inline ? 'inline' : `attachment; filename*=UTF-8''${encodeURIComponent(name.split('/').pop()!)}`,
          ResponseContentType: inline ? typeOf(name) : undefined,
        }), { expiresIn: 300 }) });
      case 'versions': {
        const res = await s3.send(new ListObjectVersionsCommand({ Bucket, Prefix: Key }));
        return reply(200, (res.Versions ?? []).filter((v) => v.Key === Key).map((v) =>
          ({ id: v.VersionId, size: v.Size, modified: v.LastModified, latest: v.IsLatest })));
      }
      case 'restore':
        if (!versionId) return reply(400, { message: 'versionId is required' });
        await s3.send(new CopyObjectCommand({ Bucket, Key,
          CopySource: `${Bucket}/${encodeURIComponent(Key)}?versionId=${encodeURIComponent(versionId)}` }));
        return reply(200, {});
      case 'delete':
        await s3.send(new DeleteObjectCommand({ Bucket, Key }));
        return reply(200, {});
      case 'mkdir':
        await s3.send(new PutObjectCommand({ Bucket, Key: `${Key}/`, Body: '' }));
        return reply(200, {});
      case 'rmdir': {
        const inside = await s3.send(new ListObjectsV2Command({ Bucket, Prefix: `${Key}/`, MaxKeys: 2 }));
        if (inside.Contents?.some((o) => o.Key !== `${Key}/`)) return reply(409, { message: 'Folder is not empty' });
        await s3.send(new DeleteObjectCommand({ Bucket, Key: `${Key}/` }));
        return reply(200, {});
      }
      case 'share': {
        const e = Date.now() + Math.min(Math.max(Number(hours) || 1, 1), 168) * 3600000;
        const iv = randomBytes(12);
        const c = createCipheriv('aes-256-gcm', await shareKey(), iv);
        const body = Buffer.concat([c.update(JSON.stringify({ k: Key, e })), c.final()]);
        return reply(200, { token: Buffer.concat([iv, c.getAuthTag(), body]).toString('base64url'), expires: e });
      }
      default:
        return reply(400, { message: 'Unknown action' });
    }
  } catch (error) {
    console.error(error);
    return reply(500, { message: 'Server error' });
  }
};