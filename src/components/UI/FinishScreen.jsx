import React from 'react';
import { Trophy, RotateCcw, Home } from 'lucide-react';
import '../../styles/Menu.css';

function formatTime(seconds) {
  if (seconds == null) return '--:--.--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export default function FinishScreen({ standings, onRestart, onMainMenu }) {
  const winner = standings[0];
  const playerWon = winner?.id === 'player';

  return (
    <div className="menu-backdrop">
      <div className="menu-panel" style={{ maxWidth: 540 }}>
        <span className="menu-badge">
          <Trophy size={12} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Checkered Flag
        </span>
        <h2 className="menu-title" style={{ fontSize: '2.1rem' }}>
          {playerWon ? 'VICTORY!' : `${winner?.name || 'Racer'} WINS!`}
        </h2>
        <p className="menu-subtitle" style={{ marginBottom: 18 }}>
          {playerWon
            ? 'You conquered the Apex Pines forest circuit ahead of the pack!'
            : `You finished the race. Winner crossed the line in ${formatTime(winner?.time)}.`}
        </p>

        <div className="standings-list">
          {standings.map((racer) => (
            <div
              key={racer.id}
              className={`standing-row ${racer.id === 'player' ? 'is-player' : ''}`}
            >
              <div className="standing-left">
                <span className="standing-rank">#{racer.rank}</span>
                <span
                  className="standing-dot"
                  style={{ backgroundColor: racer.color }}
                />
                <span className="standing-name">
                  {racer.name} {racer.id === 'player' ? '(You)' : ''}
                </span>
              </div>
              <span className="standing-time">
                {racer.finished ? formatTime(racer.time) : `Lap ${racer.lap}`}
              </span>
            </div>
          ))}
        </div>

        <div className="btn-stack">
          <button type="button" className="primary-btn" onClick={onRestart}>
            <RotateCcw size={18} />
            Race Again
          </button>
          <button type="button" className="secondary-btn" onClick={onMainMenu}>
            <Home size={17} />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
