import { useEffect, useState } from 'react';
import { fetchUserAttributes, updateUserAttributes, updatePassword } from 'aws-amplify/auth';
import './Profile.css';

export default function Profile() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [oldPassword, setOld] = useState('');
  const [newPassword, setNew] = useState('');
  const [status, setStatus] = useState('');
  const fail = (e) => setStatus(e.message);

  useEffect(() => {
    fetchUserAttributes().then((a) => { setEmail(a.email); setName(a.name || ''); }).catch(fail);
  }, []);

  const saveName = () => updateUserAttributes({ userAttributes: { name } })
    .then(() => setStatus('Name saved')).catch(fail);
  const savePassword = () => updatePassword({ oldPassword, newPassword })
    .then(() => { setStatus('Password changed'); setOld(''); setNew(''); }).catch(fail);

  return (
    <section className="profile">
      <h2>Profile</h2>
      <p>{email}</p>
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <button onClick={saveName} disabled={!name.trim()}>Save name</button>
      <label>Current password<input type="password" value={oldPassword} onChange={(e) => setOld(e.target.value)} /></label>
      <label>New password<input type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} /></label>
      <button onClick={savePassword} disabled={!oldPassword || !newPassword}>Change password</button>
      <p role="status">{status}</p>
    </section>
  );
}