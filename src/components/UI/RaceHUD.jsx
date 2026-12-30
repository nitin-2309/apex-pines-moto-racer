import React from 'react';
import { Pause, Camera, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import '../../styles/HUD.css';

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function RaceHUD({
  hud,
  countdownValue,
  gamePhase,
  cinematicCam,
  muted,
  onToggleCam,
  onToggleMute,
  onPause,
  onRestart,
}) {
  return (
    <>
      <div className="hud-overlay">
        {/* Minimal Top Bar: Race Position / Progress + Camera / Audio / Pause */}
        <div className="hud-top-bar">
          <div className="minimal-race-pill">
            <span>
              <strong>{hud.position}</strong> / {hud.totalRacers}
            </span>
            <span className="pill-sep">•</span>
            <span>{hud.progressPct}%</span>
            <span className="pill-sep">•</span>
            <span>{formatTime(hud.elapsedTime)}</span>
          </div>

          <div className="hud-right-cluster">
            <button
              type="button"
              className={`hud-btn ${cinematicCam ? 'is-active' : ''}`}
              onClick={onToggleCam}
              title="Toggle Cinematic Camera (C)"
            >
              <Camera size={14} />
              {cinematicCam ? 'Cinematic' : 'Standard'}
            </button>
            <button
              type="button"
              className="hud-btn"
              onClick={onToggleMute}
              title="Mute / Unmute Audio (M)"
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button type="button" className="hud-btn" onClick={onRestart} title="Restart Race">
              <RotateCcw size={14} />
            </button>
            <button type="button" className="hud-btn" onClick={onPause}>
              <Pause size={14} />
              Pause
            </button>
          </div>
        </div>

        {/* Minimal Bottom Bar: Controls Hint + Speed & Gear */}
        <div className="hud-bottom-bar">
          <div className="minimal-controls-hint">
            <span>SPACE Throttle</span>
            <span>•</span>
            <span>SHIFT Brake</span>
            <span>•</span>
            <span>← → Steer</span>
            <span>•</span>
            <span style={{ textTransform: 'capitalize' }}>Surface: {hud.surfaceType}</span>
          </div>

          <div className="minimal-telemetry">
            <div className="gear-box">
              <span className="telemetry-label">GEAR</span>
              <span className="gear-val">{hud.gear}</span>
            </div>
            <div className="telemetry-divider" />
            <div className="speed-box">
              <span className="speed-val">{hud.speedKmh}</span>
              <span className="telemetry-label">KM/H</span>
            </div>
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

      {/* Crash & Checkpoint Respawn Banner */}
      {hud.crashed && (
        <div className="crash-overlay">
          <div className="crash-banner">
            <div className="crash-title">CRASHED</div>
            <div className="crash-sub">
              {hud.crashReason || 'Major impact'} — Respawning at last checkpoint...
            </div>
          </div>
        </div>
      )}
    </>
  );
}
