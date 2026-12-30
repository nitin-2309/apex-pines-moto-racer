import React from 'react';
import { Play, Mountain } from 'lucide-react';
import { WEATHER_PRESETS } from '../../game/constants';
import '../../styles/Menu.css';

export default function TitleMenu({ weatherId, onSelectWeather, onStartRace }) {
  return (
    <div className="menu-backdrop">
      <div className="menu-panel">
        <span className="menu-badge">
          <Mountain size={12} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Open-World Mountain Racing
        </span>
        <h1 className="menu-title">HIMALAYA</h1>
        <p className="menu-subtitle">
          Race three rivals across steep Himalayan switchbacks and sharp hairpins—with
          full open-world freedom to leave the road, climb slopes, or fall off cliffs.
        </p>

        <div className="section-heading">Mountain Weather</div>
        <div className="weather-grid">
          {Object.values(WEATHER_PRESETS).map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`weather-card ${weatherId === preset.id ? 'is-active' : ''}`}
              onClick={() => onSelectWeather(preset.id)}
            >
              <div className="weather-name">{preset.label}</div>
              <div className="weather-desc">{preset.description}</div>
            </button>
          ))}
        </div>

        <div className="section-heading">Controls</div>
        <div className="controls-grid">
          <div className="control-row">
            <span>Throttle</span>
            <span className="key-cap">SPACE</span>
          </div>
          <div className="control-row">
            <span>Brake / Reverse</span>
            <span className="key-cap">SHIFT</span>
          </div>
          <div className="control-row">
            <span>Steer</span>
            <span className="key-cap">← / →</span>
          </div>
          <div className="control-row">
            <span>Cinematic Cam / Pause</span>
            <span className="key-cap">C / ESC</span>
          </div>
        </div>

        <button type="button" className="primary-btn" onClick={onStartRace}>
          <Play size={18} fill="currentColor" />
          Start Race
        </button>
      </div>
    </div>
  );
}
