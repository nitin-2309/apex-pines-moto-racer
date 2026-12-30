import React, { useState, useEffect, useCallback } from 'react';
import GameScene from './components/Scene/GameScene';
import TitleMenu from './components/UI/TitleMenu';
import RaceHUD from './components/UI/RaceHUD';
import PauseModal from './components/UI/PauseModal';
import { WEATHER_PRESETS } from './game/constants';
import { audioEngine } from './game/audioEngine';

export default function App() {
  const [gamePhase, setGamePhase] = useState('menu'); // 'menu' | 'riding' | 'paused'
  const [weatherId, setWeatherId] = useState('mist');
  const [cinematicCam, setCinematicCam] = useState(false);
  const [muted, setMuted] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [hud, setHud] = useState({
    speedKmh: 0,
    gear: 'N',
  });

  const weather = WEATHER_PRESETS[weatherId] || WEATHER_PRESETS.mist;

  const startRide = useCallback(() => {
    audioEngine.start();
    setResetSignal((s) => s + 1);
    setHud({ speedKmh: 0, gear: 'N' });
    setGamePhase('riding');
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts: Escape (Pause), C (Cinematic Cam), M (Mute)
  useEffect(() => {
    const onKeyDown = (e) => {
      const key = e.key?.toLowerCase();
      if (e.code === 'Escape' || e.key === 'Escape') {
        setGamePhase((prev) => {
          if (prev === 'riding') return 'paused';
          if (prev === 'paused') return 'riding';
          return prev;
        });
      } else if ((e.code === 'KeyC' || key === 'c') && gamePhase === 'riding') {
        setCinematicCam((prev) => !prev);
      } else if ((e.code === 'KeyM' || key === 'm') && gamePhase === 'riding') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gamePhase, toggleMute]);

  const handleReturnToMenu = useCallback(() => {
    setResetSignal((s) => s + 1);
    setGamePhase('menu');
  }, []);

  return (
    <div className="app-root">
      <GameScene
        gamePhase={gamePhase}
        weather={weather}
        cinematicCam={cinematicCam}
        resetSignal={resetSignal}
        onHudUpdate={setHud}
      />

      {gamePhase === 'menu' && (
        <TitleMenu
          weatherId={weatherId}
          onSelectWeather={setWeatherId}
          onStartRide={startRide}
        />
      )}

      {(gamePhase === 'riding' || gamePhase === 'paused') && (
        <RaceHUD
          hud={hud}
          cinematicCam={cinematicCam}
          muted={muted}
          onToggleCam={() => setCinematicCam((c) => !c)}
          onToggleMute={toggleMute}
          onPause={() => setGamePhase('paused')}
        />
      )}

      {gamePhase === 'paused' && (
        <PauseModal
          onResume={() => setGamePhase('riding')}
          onRestart={startRide}
          onMainMenu={handleReturnToMenu}
        />
      )}
    </div>
  );
}
