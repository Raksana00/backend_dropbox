import { useEffect, useState } from 'react';
import { api } from '../api';
import { isImage } from '../fileTypes';
import './Thumbnail.css';

// Bigger images keep the icon, so the list stays fast
const MAX_SIZE = 5 * 1024 * 1024;

export default function Thumbnail({ path, size, modified }) {
  const [url, setUrl] = useState('');
  const image = isImage(path);
  const show = image && size <= MAX_SIZE;

  // "modified" changes when a new version is uploaded, so the picture updates too
  useEffect(() => {
    if (!show) return undefined;
    let active = true;
    api('download', { name: path, inline: true })
      .then((r) => { if (active) setUrl(r.url); })
      .catch(() => {});
    return () => { active = false; };
  }, [path, modified, show]);

  if (!show || !url) return <span className="thumbnail">{image ? '🖼️' : '📄'}</span>;
  return <img className="thumbnail" src={url} alt="" onError={() => setUrl('')} />;
}
