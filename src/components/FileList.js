import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, download } from '../api';
import Upload from './Upload';
import './FileList.css';

export default function FileList() {
  const [files, setFiles] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() =>
    api('list').then((f) => { setFiles(f); setError(''); }).catch((e) => setError(e.message)), []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener('focus', load);
    return () => { clearInterval(timer); window.removeEventListener('focus', load); };
  }, [load]);

  async function remove(name) {
    if (!window.confirm(`Delete ${name}?`)) return;
    await api('delete', { name }).catch((e) => setError(e.message));
    load();
  }

  return (
    <>
      <Upload onDone={load} />
      {error && <p className="error">{error}</p>}
      {!files && !error && <p>Loading files…</p>}
      {files?.length === 0 && <p>No files yet. Upload your first one above.</p>}
      <ul className="file-list">
        {files?.map((f) => (
          <li key={f.name}>
            <div className="file-info">
              <strong>{f.name}</strong>
              <small>{(f.size / 1024).toFixed(1)} KB, {new Date(f.modified).toLocaleString()}</small>
            </div>
            <button onClick={() => download(f.name).catch((e) => setError(e.message))}>Download</button>
            <Link to={`/files/${encodeURIComponent(f.name)}`}>Versions</Link>
            <button onClick={() => remove(f.name)}>Delete</button>
          </li>
        ))}
      </ul>
    </>
  );
}
