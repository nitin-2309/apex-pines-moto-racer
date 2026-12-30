import React from 'react';
import { Pause, RotateCcw } from 'lucide-react';
import { TOTAL_LAPS } from '../../game/constants';
import '../../styles/HUD.css';

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

function getOrdinal(n) {
  if (n === 1) return 'st';
  if (n === 2) return 'nd';
  if (n === 3) return 'rd';
  return 'th';
}

export default function RaceHUD({
  hud,
  countdownValue,
  gamePhase,
  onPause,
  onRestart,
}) {
  const speedPct = Math.min(100, (hud.speedKmh / 160) * 100);

  return (
    <>
      <div className="hud-overlay">
        <div className="hud-top-bar">
          <div className="hud-left-cluster">
            {/* Race Position */}
            <div className="hud-card">
              <div className="hud-label">Position</div>
              <div className="hud-position">
                <span className="hud-pos-num">{hud.position}</span>
                <span className="hud-pos-suffix">{getOrdinal(hud.position)}</span>
                <span className="hud-pos-total">/ {hud.totalRacers}</span>
              </div>
            </div>

            {/* Lap Counter */}
            <div className="hud-card">
              <div className="hud-label">Lap</div>
              <div className="hud-value">
                {hud.lap} / {TOTAL_LAPS}
              </div>
            </div>

            {/* Race Timer */}
            <div className="hud-card">
              <div className="hud-label">Time</div>
              <div className="hud-value">{formatTime(hud.elapsedTime)}</div>
            </div>
          </div>

          <div className="hud-right-cluster">
            <button type="button" className="hud-btn" onClick={onPause}>
              <Pause size={15} />
              Pause
            </button>
            <button type="button" className="hud-btn" onClick={onRestart}>
              <RotateCcw size={15} />
              Restart
            </button>
          </div>
        </div>

        <div className="hud-bottom-bar">
          {/* Track Lap Progress Bar */}
          <div className="hud-progress-track">
            <div className="hud-label">Track Progress</div>
            <div className="progress-rail">
              {(hud.racersMap || []).map((r) => (
                <div
                  key={r.id}
                  className={`progress-dot ${r.isPlayer ? 'is-player' : ''}`}
                  style={{
                    left: `${Math.min(100, Math.max(0, r.t * 100))}%`,
                    backgroundColor: r.color,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Digital Speedometer */}
          <div className="speedometer-card">
            <div className="speed-row">
              <span className="speed-number">{hud.speedKmh}</span>
              <span className="speed-unit">KM/H</span>
            </div>
            <div className="speed-bar-bg">
              <div className="speed-bar-fill" style={{ width: `${speedPct}%` }} />
            </div>
            {hud.inPuddle && <div className="puddle-badge">Hydroplaning • Wet</div>}
          </div>
        </div>
      </div>

      {/* 3, 2, 1, GO! Countdown */}
      {gamePhase === 'countdown' && countdownValue && (
        <div className="countdown-overlay">
          <div
            key={countdownValue}
            className={`countdown-text ${countdownValue === 'GO!' ? 'is-go' : ''}`}
          >
            {countdownValue}
          </div>
        </div>
      )}
    </>
  );
}
