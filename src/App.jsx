import React, { useState, useEffect, useCallback } from 'react';
import GameScene from './components/Scene/GameScene';
import TitleMenu from './components/UI/TitleMenu';
import RaceHUD from './components/UI/RaceHUD';
import PauseModal from './components/UI/PauseModal';
import FinishScreen from './components/UI/FinishScreen';
import { WEATHER_PRESETS } from './game/constants';

export default function App() {
  const [gamePhase, setGamePhase] = useState('menu'); // 'menu' | 'countdown' | 'racing' | 'paused' | 'finished'
  const [weatherId, setWeatherId] = useState('rain');
  const [countdownValue, setCountdownValue] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [standings, setStandings] = useState([]);
  const [hud, setHud] = useState({
    speedKmh: 0,
    position: 1,
    totalRacers: 4,
    lap: 1,
    elapsedTime: 0,
    inPuddle: false,
    racersMap: [],
  });

  const weather = WEATHER_PRESETS[weatherId] || WEATHER_PRESETS.rain;

  const startCountdownRace = useCallback(() => {
    setResetSignal((s) => s + 1);
    setStandings([]);
    setHud((prev) => ({
      ...prev,
      speedKmh: 0,
      lap: 1,
      elapsedTime: 0,
      inPuddle: false,
    }));
    setGamePhase('countdown');
    setCountdownValue('3');
  }, []);

  // 3, 2, 1, GO! countdown sequence
  useEffect(() => {
    if (gamePhase !== 'countdown') return;

    const t1 = setTimeout(() => setCountdownValue('2'), 850);
    const t2 = setTimeout(() => setCountdownValue('1'), 1700);
    const t3 = setTimeout(() => {
      setCountdownValue('GO!');
      setGamePhase('racing');
    }, 2550);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [gamePhase]);

  // Clear "GO!" badge shortly after racing starts
  useEffect(() => {
    if (gamePhase === 'racing' && countdownValue === 'GO!') {
      const t = setTimeout(() => setCountdownValue(null), 900);
      return () => clearTimeout(t);
    }
  }, [gamePhase, countdownValue]);

  // Escape key to pause / resume
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Escape') {
        setGamePhase((prev) => {
          if (prev === 'racing') return 'paused';
          if (prev === 'paused') return 'racing';
          return prev;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
        resetSignal={resetSignal}
        onHudUpdate={setHud}
        onRaceFinish={handleRaceFinish}
      />

      {gamePhase === 'menu' && (
        <TitleMenu
          weatherId={weatherId}
          onSelectWeather={setWeatherId}
          onStartRace={startCountdownRace}
        />
      )}

      {(gamePhase === 'countdown' || gamePhase === 'racing' || gamePhase === 'paused') && (
        <RaceHUD
          hud={hud}
          countdownValue={countdownValue}
          gamePhase={gamePhase}
          onPause={() => setGamePhase('paused')}
          onRestart={startCountdownRace}
        />
      )}

      {gamePhase === 'paused' && (
        <PauseModal
          onResume={() => setGamePhase('racing')}
          onRestart={startCountdownRace}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {gamePhase === 'finished' && (
        <FinishScreen
          standings={standings}
          onRestart={startCountdownRace}
          onMainMenu={handleReturnToMenu}
        />
      )}
    </div>
  );
}
