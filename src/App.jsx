import React, { useState, useEffect, useCallback } from 'react';
import GameScene from './components/Scene/GameScene';
import TitleMenu from './components/UI/TitleMenu';
import RaceHUD from './components/UI/RaceHUD';
import PauseModal from './components/UI/PauseModal';
import FinishScreen from './components/UI/FinishScreen';
import { WEATHER_PRESETS } from './game/constants';
import { audioEngine } from './game/audioEngine';

export default function App() {
  const [gamePhase, setGamePhase] = useState('menu'); // 'menu' | 'countdown' | 'racing' | 'paused' | 'finished'
  const [weatherId, setWeatherId] = useState('mist');
  const [countdownValue, setCountdownValue] = useState(null);
  const [cinematicCam, setCinematicCam] = useState(false);
  const [muted, setMuted] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [standings, setStandings] = useState([]);
  const [hud, setHud] = useState({
    speedKmh: 0,
    gear: 'N',
    position: 1,
    totalRacers: 4,
    progressPct: 0,
    elapsedTime: 0,
    crashed: false,
    crashReason: '',
    surfaceType: 'asphalt',
  });

  const weather = WEATHER_PRESETS[weatherId] || WEATHER_PRESETS.mist;

  const startRace = useCallback(() => {
    audioEngine.start();
    setResetSignal((s) => s + 1);
    setStandings([]);
    setHud((prev) => ({
      ...prev,
      speedKmh: 0,
      gear: 'N',
      progressPct: 0,
      elapsedTime: 0,
      crashed: false,
      crashReason: '',
    }));
    setGamePhase('countdown');
    setCountdownValue('3');
  }, []);

  useEffect(() => {
    if (gamePhase !== 'countdown') return;
    const t1 = setTimeout(() => setCountdownValue('2'), 800);
    const t2 = setTimeout(() => setCountdownValue('1'), 1600);
    const t3 = setTimeout(() => {
      setCountdownValue('GO!');
      setGamePhase('racing');
    }, 2400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [gamePhase]);

  useEffect(() => {
    if (gamePhase === 'racing' && countdownValue === 'GO!') {
      const t = setTimeout(() => setCountdownValue(null), 850);
      return () => clearTimeout(t);
    }
  }, [gamePhase, countdownValue]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      const key = e.key?.toLowerCase();
      if (e.code === 'Escape' || e.key === 'Escape') {
        setGamePhase((prev) => {
          if (prev === 'racing') return 'paused';
          if (prev === 'paused') return 'riding' === 'riding' ? 'racing' : prev;
          return prev;
        });
      } else if ((e.code === 'KeyC' || key === 'c') && gamePhase === 'racing') {
        setCinematicCam((prev) => !prev);
      } else if ((e.code === 'KeyM' || key === 'm') && gamePhase === 'racing') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gamePhase, toggleMute]);

  const handleRaceFinish = useCallback((finalStandings) => {
    setStandings(finalStandings);
    setGamePhase('finished');
  }, []);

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
        onRaceFinish={handleRaceFinish}
      />

      {gamePhase === 'menu' && (
        <TitleMenu
          weatherId={weatherId}
          onSelectWeather={setWeatherId}
          onStartRace={startRace}
        />
      )}

      {(gamePhase === 'countdown' || gamePhase === 'racing' || gamePhase === 'paused') && (
        <RaceHUD
          hud={hud}
          countdownValue={countdownValue}
          gamePhase={gamePhase}
          cinematicCam={cinematicCam}
          muted={muted}
          onToggleCam={() => setCinematicCam((c) => !c)}
          onToggleMute={toggleMute}
          onPause={() => setGamePhase('paused')}
          onRestart={startRace}
        />
      )}

      {gamePhase === 'paused' && (
        <PauseModal
          onResume={() => setGamePhase('racing')}
          onRestart={startRace}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {gamePhase === 'finished' && (
        <FinishScreen
          standings={standings}
          onRestart={startRace}
          onMainMenu={handleReturnToMenu}
        />
      )}
    </div>
  );
}
