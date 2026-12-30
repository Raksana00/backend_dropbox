import { useCallback, useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api, download } from '../api';
import './VersionList.css';

export default function VersionList() {
  const name = useSearchParams()[0].get('file') || '';
  const [versions, setVersions] = useState(null);
  const [error, setError] = useState('');
  const fail = (e) => setError(e.message);

  const load = useCallback(() => api('versions', { name }).then(setVersions).catch(fail), [name]);
  useEffect(() => { load(); }, [load]);

  return (
    <section>
      <Link to={`/?dir=${encodeURIComponent(name.slice(0, name.lastIndexOf('/') + 1))}`}>Back to files</Link>
      <h2 className="version-title">Versions of {name}</h2>
      {error && <p className="error">{error}</p>}
      {!versions && !error && <p>Loading versions…</p>}
      <ol className="version-list" reversed>
        {versions?.map((v) => (
          <li key={v.id} className={v.latest ? 'current' : ''}>
            <span>{new Date(v.modified).toLocaleString()}, {(v.size / 1024).toFixed(1)} KB {v.latest && '(current)'}</span>
            <button onClick={() => download(name, v.id).catch(fail)}>Download</button>
            {!v.latest && (
              <button onClick={() => api('restore', { name, versionId: v.id }).then(load).catch(fail)}>Restore</button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}