import React from 'react';
import { Pause, Camera, Volume2, VolumeX } from 'lucide-react';
import '../../styles/HUD.css';

export default function RaceHUD({
  hud,
  cinematicCam,
  muted,
  onToggleCam,
  onToggleMute,
  onPause,
}) {
  return (
    <div className="hud-overlay">
      {/* Minimal Top-Right Controls */}
      <div className="hud-top-bar" style={{ justifyContent: 'flex-end' }}>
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
          <button type="button" className="hud-btn" onClick={onPause}>
            <Pause size={14} />
            Pause
          </button>
        </div>
      </div>

      {/* Minimal Bottom Bar: Subtle Controls + Speed & Gear */}
      <div className="hud-bottom-bar">
        <div className="minimal-controls-hint">
          <span>SPACE Throttle</span>
          <span>•</span>
          <span>SHIFT Brake</span>
          <span>•</span>
          <span>← → Steer</span>
          <span>•</span>
          <span>C Camera</span>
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
  );
}
