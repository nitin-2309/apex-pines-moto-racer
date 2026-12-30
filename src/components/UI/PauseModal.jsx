import React from 'react';
import { Play, RotateCcw, Home } from 'lucide-react';
import '../../styles/Menu.css';

export default function PauseModal({ onResume, onRestart, onMainMenu }) {
  return (
    <div className="menu-backdrop">
      <div className="menu-panel" style={{ maxWidth: 420 }}>
        <span className="menu-badge">Ride Paused</span>
        <h2 className="menu-title" style={{ fontSize: '1.9rem', marginBottom: 18 }}>
          PAUSED
        </h2>

        <div className="btn-stack">
          <button type="button" className="primary-btn" onClick={onResume}>
            <Play size={17} fill="currentColor" />
            Resume Ride
          </button>
          <button type="button" className="secondary-btn" onClick={onRestart}>
            <RotateCcw size={16} />
            Reset to Valley
          </button>
          <button type="button" className="secondary-btn" onClick={onMainMenu}>
            <Home size={16} />
            Change Weather / Menu
          </button>
        </div>
      </div>
    </div>
  );
}
