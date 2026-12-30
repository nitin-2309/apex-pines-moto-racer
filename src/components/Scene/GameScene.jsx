import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Track from '../Environment/Track';
import ForestTerrain from '../Environment/ForestTerrain';
import WeatherAndLighting from '../Environment/WeatherAndLighting';
import PlayerBike from '../Racers/PlayerBike';
import AIRacer from '../Racers/AIRacer';
import { AI_RACERS } from '../../game/constants';

function RaceDirector({ gamePhase, raceStateRef, onHudUpdate, onRaceFinish }) {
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

    // Sort racers by finished status (earliest finishTime first), then totalProgress
    const allRacers = Object.values(rs.racers);
    const sorted = [...allRacers].sort((a, b) => {
      if (a.finished && b.finished) {
        return (a.finishTime ?? 9999) - (b.finishTime ?? 9999);
      }
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalProgress - a.totalProgress;
    });

    const playerRank = sorted.findIndex((r) => r.id === 'player') + 1 || 1;
    const playerData = rs.racers.player;

    // Trigger race completion when player finishes OR when any racer finishes and player finishes
    // (Per spec: race finishes when player or an opponent completes the required route)
    const anyFinished = sorted.some((r) => r.finished);
    if (gamePhase === 'racing' && anyFinished && !finishedReportedRef.current) {
      finishedReportedRef.current = true;
      const finalStandings = sorted.map((r, index) => ({
        rank: index + 1,
        id: r.id,
        name: r.name,
        color: r.color,
        finished: r.finished,
        time: r.finished ? r.finishTime : rs.elapsedTime,
        lap: r.lap,
        progress: r.totalProgress,
      }));
      onRaceFinish(finalStandings);
    }

    // Throttle React HUD updates to ~15 Hz
    hudTimerRef.current += dt;
    if (hudTimerRef.current >= 0.065) {
      hudTimerRef.current = 0;
      onHudUpdate({
        speedKmh: Math.round((playerData?.speed || 0) * 3.6),
        position: playerRank,
        totalRacers: allRacers.length || 4,
        lap: playerData?.lap || 1,
        elapsedTime: rs.elapsedTime,
        inPuddle: rs.playerInPuddle,
        racersMap: sorted.map((r) => ({
          id: r.id,
          color: r.color,
          t: r.t,
          isPlayer: r.id === 'player',
        })),
      });
    }
  });

  return null;
}

export default function GameScene({
  gamePhase,
  weather,
  resetSignal,
  onHudUpdate,
  onRaceFinish,
}) {
  const raceStateRef = useRef({
    elapsedTime: 0,
    playerInPuddle: false,
    playerPos: new THREE.Vector3(),
    playerSpeed: 0,
    racers: {},
  });

  useEffect(() => {
    raceStateRef.current.elapsedTime = 0;
    raceStateRef.current.playerInPuddle = false;
  }, [resetSignal]);

  return (
    <div className="canvas-wrapper">
      <Canvas
        shadows
        dpr={[1, 1.25]}
        camera={{ fov: 62, near: 0.2, far: 750, position: [0, 3, 8] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
      >
        <WeatherAndLighting weather={weather} raceStateRef={raceStateRef} />
        <ForestTerrain wetness={weather.wetness} />
        <Track wetness={weather.wetness} />

        <PlayerBike
          gamePhase={gamePhase}
          weather={weather}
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
          raceStateRef={raceStateRef}
          onHudUpdate={onHudUpdate}
          onRaceFinish={onRaceFinish}
        />
      </Canvas>
    </div>
  );
}
