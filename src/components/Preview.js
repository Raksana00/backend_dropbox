import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import './Preview.css';

export default function Preview() {
  const file = useSearchParams()[0].get('file') || '';
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const ext = file.split('.').pop().toLowerCase();

  useEffect(() => {
    api('download', { name: file, inline: true }).then((r) => setUrl(r.url)).catch((e) => setError(e.message));
  }, [file]);

  let view = <p>No preview for this file type. <a href={url}>Open file</a></p>;
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) view = <img src={url} alt={file} />;
  if (['pdf', 'txt', 'md', 'csv'].includes(ext)) view = <iframe src={url} title={file} />;
  if (ext === 'mp4') view = <video src={url} controls />;
  if (ext === 'mp3') view = <audio src={url} controls />;

  return (
    <section className="preview">
      <Link to={`/?dir=${encodeURIComponent(file.slice(0, file.lastIndexOf('/') + 1))}`}>Back to files</Link>
      <h2>{file.split('/').pop()}</h2>
      {error ? <p className="error">{error}</p> : url ? view : <p>Loading…</p>}
    </section>
  );
}