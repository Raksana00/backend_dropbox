import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, download } from '../api';
import { isImage } from '../fileTypes';
import './Preview.css';

export default function Preview() {
  const file = useSearchParams()[0].get('file') || '';
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const ext = file.split('.').pop().toLowerCase();

  useEffect(() => {
    let active = true;
    setUrl('');
    setError('');
    api('download', { name: file, inline: true })
      .then((r) => { if (active) setUrl(r.url); })
      .catch((e) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [file]);

  const brokenImage = () => setError('This image cannot be shown. The file may be damaged or in a format your browser does not support. You can still download it.');

  let view = <p>No preview for this file type. <a href={url}>Open file</a></p>;
  if (isImage(file)) view = <img src={url} alt={file.split('/').pop()} onError={brokenImage} />;
  if (['pdf', 'txt', 'md', 'csv'].includes(ext)) view = <iframe src={url} title={file} />;
  if (ext === 'mp4') view = <video src={url} controls />;
  if (ext === 'mp3') view = <audio src={url} controls />;

  return (
    <section className="preview">
      <Link to={`/?dir=${encodeURIComponent(file.slice(0, file.lastIndexOf('/') + 1))}`}>Back to files</Link>
      <h2>{file.split('/').pop()}</h2>
      <p><button onClick={() => download(file).catch((e) => setError(e.message))}>Download</button></p>
      {error ? <p className="error">{error}</p> : url ? view : <p>Loading…</p>}
    </section>
  );
}