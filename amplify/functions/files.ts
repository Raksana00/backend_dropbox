import { S3Client, ListObjectsV2Command, ListObjectVersionsCommand, PutObjectCommand,
  GetObjectCommand, CopyObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({});
const Bucket = process.env.BUCKET!;
const reply = (statusCode: number, body: unknown) =>
  ({ statusCode, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

export const handler = async (event: any) => {
  try {
    const prefix = `users/${event.requestContext.authorizer.jwt.claims.sub}/`;
    const { action, name, versionId } = JSON.parse(event.body || '{}');

    if (action === 'list') {
      const files: unknown[] = [];
      let token: string | undefined;
      do {
        const page = await s3.send(new ListObjectsV2Command({ Bucket, Prefix: prefix, ContinuationToken: token }));
        for (const o of page.Contents ?? [])
          files.push({ name: o.Key!.slice(prefix.length), size: o.Size, modified: o.LastModified });
        token = page.NextContinuationToken;
      } while (token);
      return reply(200, files);
    }

    if (typeof name !== 'string' || !name || name.includes('/') || name.length > 200)
      return reply(400, { message: 'Invalid file name' });
    const Key = prefix + name;

    switch (action) {
      case 'upload':
        return reply(200, { url: await getSignedUrl(s3, new PutObjectCommand({ Bucket, Key }), { expiresIn: 300 }) });
      case 'download':
        return reply(200, { url: await getSignedUrl(s3, new GetObjectCommand({
          Bucket, Key, VersionId: versionId,
          ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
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
      default:
        return reply(400, { message: 'Unknown action' });
    }
  } catch (error) {
    console.error(error);
    return reply(500, { message: 'Server error' });
  }
};
