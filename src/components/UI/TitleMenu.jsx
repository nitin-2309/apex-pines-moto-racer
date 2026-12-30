import React from 'react';
import { Play, CloudRain } from 'lucide-react';
import { WEATHER_PRESETS, TOTAL_LAPS } from '../../game/constants';
import '../../styles/Menu.css';

export default function TitleMenu({ weatherId, onSelectWeather, onStartRace }) {
  return (
    <div className="menu-backdrop">
      <div className="menu-panel">
        <span className="menu-badge">Forest Superbike Circuit • {TOTAL_LAPS} Laps</span>
        <h1 className="menu-title">APEX PINES</h1>
        <p className="menu-subtitle">
          Carve through dense pine valleys, wet reflective asphalt, and dynamic
          forest weather against three rival superbikes.
        </p>

        <div className="section-heading">
          <CloudRain size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Environmental Conditions
        </div>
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
            <span>Accelerate</span>
            <span className="key-cap">SPACE</span>
          </div>
          <div className="control-row">
            <span>Brake / Reverse</span>
            <span className="key-cap">SHIFT</span>
          </div>
          <div className="control-row">
            <span>Steer Left / Right</span>
            <span className="key-cap">← / →</span>
          </div>
          <div className="control-row">
            <span>Pause / Resume</span>
            <span className="key-cap">ESC</span>
          </div>
        </div>

        <button type="button" className="primary-btn" onClick={onStartRace}>
          <Play size={20} fill="currentColor" />
          Start Race
        </button>
      </div>
    </div>
  );
}
