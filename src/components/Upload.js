import { useState } from 'react';
import { api } from '../api';
import './Upload.css';

export default function Upload({ dir, onDone }) {
  const [status, setStatus] = useState('');

  async function send(fileList) {
    try {
      for (const file of fileList) {
        setStatus(`Uploading ${file.name}…`);
        const { url } = await api('upload', { name: dir + file.name });
        const res = await fetch(url, { method: 'PUT', body: file });
        if (!res.ok) throw new Error(`Could not upload ${file.name}`);
      }
      setStatus('Uploaded');
    } catch (e) {
      setStatus(e.message);
    }
    onDone();
  }

  return (
    <label className="upload" onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); send([...e.dataTransfer.files]); }}>
      <strong>Drop files here or click to upload</strong>
      <span>Uploading a file with the same name creates a new version.</span>
      <input type="file" multiple onChange={(e) => { send([...e.target.files]); e.target.value = ''; }} />
      <span role="status">{status}</span>
    </label>
  );
}