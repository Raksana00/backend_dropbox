import { NavLink } from 'react-router-dom';
import './Header.css';

export default function Header({ email, signOut }) {
  return (
    <header className="header">
      <span className="header-logo">◆ My Dropbox</span>
      <NavLink to="/" end>All files</NavLink>
      <NavLink to="/profile">Profile</NavLink>
      <span className="header-user">{email}</span>
      <button onClick={signOut}>Sign out</button>
    </header>
  );
}