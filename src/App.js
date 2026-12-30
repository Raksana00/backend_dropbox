import { Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import FileList from './components/FileList';
import Preview from './components/Preview';
import Profile from './components/Profile';
import VersionList from './components/VersionList';
import './App.css';

export default function App({ signOut, email }) {
  return (
    <div className="app">
      <Header email={email} signOut={signOut} />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<FileList />} />
          <Route path="/versions" element={<VersionList />} />
          <Route path="/preview" element={<Preview />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}