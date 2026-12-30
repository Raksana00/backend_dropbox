import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import outputs from '../../amplify_outputs.json';
import { api, download } from '../api';
import Thumbnail from './Thumbnail';
import Upload from './Upload';
import './FileList.css';

const base = (path) => path.replace(/\/$/, '').split('/').pop();
const toDir = (dir) => `/?dir=${encodeURIComponent(dir)}`;
const toPreview = (path) => `/preview?file=${encodeURIComponent(path)}`;

export default function FileList() {
  const dir = useSearchParams()[0].get('dir') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [link, setLink] = useState(null);
  const [hours, setHours] = useState(24);
  const fail = (e) => setError(e.message);

  // Ignore a slow answer for a folder the user has already left
  const current = useRef(dir);
  current.current = dir;
  const load = useCallback(() =>
    api('list', { dir }).then((d) => {
      if (current.current !== dir) return;
      setData(d);
      setError('');
    }).catch(fail), [dir]);

  // Sync: refresh every 15s and when the window gets focus
  useEffect(() => {
    setData(null);
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener('focus', load);
    return () => { clearInterval(timer); window.removeEventListener('focus', load); };
  }, [load]);

  const act = (action, body) => api(action, body).then(load).catch(fail);

  function newFolder() {
    const folder = window.prompt('Folder name')?.trim();
    if (!folder) return;
    if (folder.includes('/')) return setError('A folder name cannot contain /');
    act('mkdir', { name: dir + folder });
  }

  const share = (path) => api('share', { name: path, hours })
    .then((r) => setLink({ url: `${outputs.custom.apiUrl}/share?t=${r.token}`, expires: r.expires }))
    .catch(fail);

  const crumbs = dir.split('/').filter(Boolean);
  const parts = crumbs.map((part, i) => ({ part, to: toDir(`${crumbs.slice(0, i + 1).join('/')}/`) }));

  return (
    <>
      <nav className="crumbs">
        <Link to="/">All files</Link>
        {parts.map((c) => <Link key={c.to} to={c.to}>/ {c.part}</Link>)}
      </nav>
      <div className="toolbar">
        <button onClick={newFolder}>New folder</button>
        <label>Share links last{' '}
          <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            <option value={1}>1 hour</option><option value={24}>1 day</option><option value={168}>7 days</option>
          </select>
        </label>
      </div>
      <Upload dir={dir} onDone={load} />
      {link && (
        <p className="share">
          Link valid until {new Date(link.expires).toLocaleString()}
          <input readOnly value={link.url} onFocus={(e) => e.target.select()} />
          <button onClick={() => navigator.clipboard.writeText(link.url)}>Copy</button>
        </p>
      )}
      {error && <p className="error">{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data && !data.folders.length && !data.files.length && <p>This folder is empty.</p>}
      <ul className="file-list">
        {data?.folders.map((f) => (
          <li key={f}>
            <Link className="folder-icon" to={toDir(f)} tabIndex={-1} aria-hidden="true">📁</Link>
            <Link className="file-info" to={toDir(f)}>{base(f)}</Link>
            <button onClick={() => act('rmdir', { name: f.slice(0, -1) })}>Delete</button>
          </li>
        ))}
        {data?.files.map((f) => (
          <li key={f.path}>
            <Link to={toPreview(f.path)} tabIndex={-1} aria-hidden="true">
              <Thumbnail path={f.path} size={f.size} modified={f.modified} />
            </Link>
            <div className="file-info">
              <Link to={toPreview(f.path)}>{base(f.path)}</Link>
              <small>{(f.size / 1024).toFixed(1)} KB, {new Date(f.modified).toLocaleString()}</small>
            </div>
            <Link to={toPreview(f.path)}>Preview</Link>
            <button onClick={() => download(f.path).catch(fail)}>Download</button>
            <button onClick={() => share(f.path)}>Share</button>
            <Link to={`/versions?file=${encodeURIComponent(f.path)}`}>Versions</Link>
            <button onClick={() => window.confirm(`Delete ${base(f.path)}?`) && act('delete', { name: f.path })}>Delete</button>
          </li>
        ))}
      </ul>
    </>
  );
}