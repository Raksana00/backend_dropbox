import { Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import FileList from './components/FileList';
import VersionList from './components/VersionList';
import './App.css';

export default function App({ signOut, email }) {
  return (
    <div className="app">
      <Header email={email} signOut={signOut} />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<FileList />} />
          <Route path="/files/:name" element={<VersionList />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
