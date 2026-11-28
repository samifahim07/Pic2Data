import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Apply the saved theme before the first paint so there is no flash of the wrong theme.
try {
  const saved = localStorage.getItem('pic2data-theme');
  const valid = ['light', 'dark', 'forest'];
  document.documentElement.setAttribute('data-theme', valid.includes(saved) ? saved : 'light');
} catch {
  document.documentElement.setAttribute('data-theme', 'light');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
