import { Link } from 'react-router-dom';
import './Header.css';

export default function Header({ email, signOut }) {
  return (
    <header className="header">
      <Link to="/" className="header-logo">My Dropbox</Link>
      <span className="header-user">{email}</span>
      <button onClick={signOut}>Sign out</button>
    </header>
  );
}
