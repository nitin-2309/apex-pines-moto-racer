import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Track from '../Environment/Track';
import ForestTerrain from '../Environment/ForestTerrain';
import WeatherAndLighting from '../Environment/WeatherAndLighting';
import PlayerBike from '../Racers/PlayerBike';
import AIRacer from '../Racers/AIRacer';
import { AI_RACERS, TOTAL_LAPS } from '../../game/constants';
import { audioEngine } from '../../game/audioEngine';

function RaceDirector({ gamePhase, weather, raceStateRef, onHudUpdate, onRaceFinish }) {
  const hudTimerRef = useRef(0);
  const finishedReportedRef = useRef(false);

  useEffect(() => {
    if (gamePhase === 'countdown' || gamePhase === 'menu') {
      finishedReportedRef.current = false;
    }
  }, [gamePhase]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const rs = raceStateRef.current;
    if (!rs) return;

    if (gamePhase === 'racing') {
      rs.elapsedTime += dt;
    }

    audioEngine.update({
      speed: rs.playerSpeed || 0,
      gear: rs.playerGear || 'N',
      isRaining: weather.rainCount > 0,
      paused: gamePhase !== 'racing',
    });

    const allRacers = Object.values(rs.racers);
    const sorted = [...allRacers].sort((a, b) => {
      if (a.finished && b.finished) {
        return (a.finishTime ?? 9999) - (b.finishTime ?? 9999);
      }
      if (a.finished) return -1;
      if (b.finished) return 1;
      return (b.totalProgress ?? 0) - (a.totalProgress ?? 0);
    });

    const playerRank = sorted.findIndex((r) => r.id === 'player') + 1 || 1;
    const playerData = rs.racers.player;

    const anyFinished = sorted.some((r) => r.finished);
    if (gamePhase === 'racing' && anyFinished && !finishedReportedRef.current) {
      finishedReportedRef.current = true;
      const finalStandings = sorted.map((r, index) => ({
        rank: index + 1,
        id: r.id,
        name: r.name,
        color: r.color || '#ff9500',
        finished: r.finished,
        time: r.finished ? r.finishTime : rs.elapsedTime,
        lap: r.lap || 1,
      }));
      onRaceFinish(finalStandings);
    }

    hudTimerRef.current += dt;
    if (hudTimerRef.current >= 0.075) {
      hudTimerRef.current = 0;
      const pct = Math.max(0, Math.min(100, Math.round(((playerData?.totalProgress ?? 0) / TOTAL_LAPS) * 100)));
      onHudUpdate({
        speedKmh: Math.round(Math.abs(rs.playerSpeed || 0) * 3.6),
        gear: rs.playerGear || 'N',
        position: playerRank,
        totalRacers: allRacers.length || 4,
        progressPct: pct,
        elapsedTime: rs.elapsedTime,
        crashed: Boolean(rs.playerCrashed),
        crashReason: rs.crashReason || '',
        surfaceType: rs.surfaceType || 'asphalt',
      });
    }
  });

  return null;
}

export default function GameScene({
  gamePhase,
  weather,
  cinematicCam,
  resetSignal,
  onHudUpdate,
  onRaceFinish,
}) {
  const raceStateRef = useRef({
    elapsedTime: 0,
    playerInPuddle: false,
    playerPos: new THREE.Vector3(),
    playerSpeed: 0,
    playerGear: 'N',
    playerCrashed: false,
    crashReason: '',
    surfaceType: 'asphalt',
    racers: {},
  });

  useEffect(() => {
    raceStateRef.current.elapsedTime = 0;
    raceStateRef.current.playerInPuddle = false;
    raceStateRef.current.playerSpeed = 0;
    raceStateRef.current.playerGear = 'N';
    raceStateRef.current.playerCrashed = false;
    raceStateRef.current.crashReason = '';
  }, [resetSignal]);

  return (
    <div className="canvas-wrapper">
      <Canvas
        shadows
        dpr={[1, 1.25]}
        camera={{ fov: 58, near: 0.2, far: 950, position: [0, 3, 8] }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <WeatherAndLighting weather={weather} raceStateRef={raceStateRef} />
        <ForestTerrain wetness={weather.wetness} />
        <Track wetness={weather.wetness} />

        <PlayerBike
          gamePhase={gamePhase}
          weather={weather}
          cinematicCam={cinematicCam}
          raceStateRef={raceStateRef}
          resetSignal={resetSignal}
        />

        {AI_RACERS.map((ai) => (
          <AIRacer
            key={ai.id}
            config={ai}
            gamePhase={gamePhase}
            weather={weather}
            raceStateRef={raceStateRef}
            resetSignal={resetSignal}
          />
        ))}

        <RaceDirector
          gamePhase={gamePhase}
          weather={weather}
          raceStateRef={raceStateRef}
          onHudUpdate={onHudUpdate}
          onRaceFinish={onRaceFinish}
        />
      </Canvas>
    </div>
  );
}
