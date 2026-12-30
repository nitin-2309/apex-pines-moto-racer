import React from 'react';
import { Play, RotateCcw, Home } from 'lucide-react';
import '../../styles/Menu.css';

export default function PauseModal({ onResume, onRestart, onMainMenu }) {
  return (
    <div className="menu-backdrop">
      <div className="menu-panel" style={{ maxWidth: 440 }}>
        <span className="menu-badge">Race Paused</span>
        <h2 className="menu-title" style={{ fontSize: '2rem', marginBottom: 18 }}>
          PAUSED
        </h2>

        <div className="btn-stack">
          <button type="button" className="primary-btn" onClick={onResume}>
            <Play size={18} fill="currentColor" />
            Resume Race
          </button>
          <button type="button" className="secondary-btn" onClick={onRestart}>
            <RotateCcw size={17} />
            Restart Race
          </button>
          <button type="button" className="secondary-btn" onClick={onMainMenu}>
            <Home size={17} />
            Back to Title Menu
          </button>
        </div>
      </div>
    </div>
  );
}
