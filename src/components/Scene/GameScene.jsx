import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Track from '../Environment/Track';
import ForestTerrain from '../Environment/ForestTerrain';
import WeatherAndLighting from '../Environment/WeatherAndLighting';
import PlayerBike from '../Racers/PlayerBike';
import AIRacer from '../Racers/AIRacer';
import { COMPANION_RIDERS } from '../../game/constants';
import { audioEngine } from '../../game/audioEngine';

function RideDirector({ gamePhase, weather, raceStateRef, onHudUpdate }) {
  const hudTimerRef = useRef(0);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const rs = raceStateRef.current;
    if (!rs) return;

    audioEngine.update({
      speed: rs.playerSpeed || 0,
      gear: rs.playerGear || 'N',
      isRaining: weather.rainCount > 0,
      paused: gamePhase !== 'riding',
    });

    hudTimerRef.current += dt;
    if (hudTimerRef.current >= 0.08) {
      hudTimerRef.current = 0;
      onHudUpdate({
        speedKmh: Math.round(Math.abs(rs.playerSpeed || 0) * 3.6),
        gear: rs.playerGear || 'N',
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
}) {
  const raceStateRef = useRef({
    playerInPuddle: false,
    playerPos: new THREE.Vector3(),
    playerSpeed: 0,
    playerGear: 'N',
    racers: {},
  });

  useEffect(() => {
    raceStateRef.current.playerInPuddle = false;
    raceStateRef.current.playerSpeed = 0;
    raceStateRef.current.playerGear = 'N';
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

        {COMPANION_RIDERS.map((rider) => (
          <AIRacer
            key={rider.id}
            config={rider}
            gamePhase={gamePhase}
            weather={weather}
            raceStateRef={raceStateRef}
            resetSignal={resetSignal}
          />
        ))}

        <RideDirector
          gamePhase={gamePhase}
          weather={weather}
          raceStateRef={raceStateRef}
          onHudUpdate={onHudUpdate}
        />
      </Canvas>
    </div>
  );
}
