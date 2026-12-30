import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

/**
 * Detailed 3D Rally / Supermoto Motorcycle + Articulated Human Rider
 * Features armored motocross gear, helmet with peak & goggles, articulated limbs,
 * knobby tires, brake discs, suspension forks, radiator shrouds, and dynamic lights.
 */
export default function MotorcycleModel({
  color = '#ff8800',
  helmetColor = '#f5f5f7',
  suitColor = '#1a1c22',
  isPlayer = false,
  headlightIntensity = 12,
  wheelRotRef,
  steerRef,
  leanRef,
  brakeRef,
  pitchRef,
}) {
  const leanGroupRef = useRef();
  const frontForkRef = useRef();
  const frontWheelRef = useRef();
  const rearWheelRef = useRef();
  const riderTorsoRef = useRef();
  const riderHeadRef = useRef();
  const brakeLightMatRef = useRef();
  const spotLightRef = useRef();
  const spotTargetRef = useRef();

  useEffect(() => {
    if (spotLightRef.current && spotTargetRef.current) {
      spotLightRef.current.target = spotTargetRef.current;
    }
  }, []);

  const localUpdateRef = useRef(null);
  localUpdateRef.current = () => {
    const lean = leanRef?.current || 0;
    const steer = steerRef?.current || 0;
    const wheelRot = wheelRotRef?.current || 0;
    const braking = brakeRef?.current || false;
    const pitch = pitchRef?.current || 0;

    if (leanGroupRef.current) {
      leanGroupRef.current.rotation.z = lean;
      leanGroupRef.current.rotation.x = pitch;
    }
    if (frontForkRef.current) {
      frontForkRef.current.rotation.y = steer * 0.48;
    }
    if (frontWheelRef.current) {
      frontWheelRef.current.rotation.x = wheelRot;
    }
    if (rearWheelRef.current) {
      rearWheelRef.current.rotation.x = wheelRot;
    }
    if (riderTorsoRef.current) {
      riderTorsoRef.current.rotation.z = lean * 0.34;
    }
    if (riderHeadRef.current) {
      // Rider keeps head slightly counter-tilted / looking into the corner
      riderHeadRef.current.rotation.y = steer * 0.25;
      riderHeadRef.current.rotation.z = -lean * 0.18;
    }
    if (brakeLightMatRef.current) {
      brakeLightMatRef.current.emissiveIntensity = braking ? 5.5 : 1.2;
    }
  };

  return (
    <group
      ref={(node) => {
        if (node) node.userData.updateVisuals = () => localUpdateRef.current?.();
      }}
    >
      <group ref={leanGroupRef} position={[0, 0, 0]}>
        {/* === REAR WHEEL & SWINGARM === */}
        <group position={[0, 0.35, 0.74]}>
          <group ref={rearWheelRef}>
            {/* Knobby Rally Tire (torus in YZ plane, axle along X) */}
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.29, 0.105, 14, 28]} />
              <meshStandardMaterial color="#181a1d" roughness={0.9} />
            </mesh>
            {/* Tire Tread Lugs for visible rolling */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((lug) => {
              const a = (lug * Math.PI) / 4;
              return (
                <mesh
                  key={`rlug-${lug}`}
                  position={[0, Math.cos(a) * 0.39, Math.sin(a) * 0.39]}
                  rotation={[a, 0, 0]}
                >
                  <boxGeometry args={[0.16, 0.03, 0.045]} />
                  <meshStandardMaterial color="#111316" roughness={0.95} />
                </mesh>
              );
            })}
            {/* Alloy Rim */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.205, 0.205, 0.14, 18]} />
              <meshStandardMaterial color="#252930" metalness={0.85} roughness={0.22} />
            </mesh>
            {/* Spokes */}
            {[0, 1, 2, 3].map((s) => (
              <mesh key={s} rotation={[(s * Math.PI) / 4, 0, 0]}>
                <boxGeometry args={[0.15, 0.4, 0.025]} />
                <meshStandardMaterial color="#9aa3b2" metalness={0.88} roughness={0.2} />
              </mesh>
            ))}
          </group>
          {/* Rear Brake Disc & Caliper */}
          <mesh position={[-0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.165, 0.165, 0.022, 18]} />
            <meshStandardMaterial color="#b8c0cc" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[-0.1, 0.12, -0.05]}>
            <boxGeometry args={[0.045, 0.08, 0.07]} />
            <meshStandardMaterial color="#d4af37" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Rear Sprocket */}
          <mesh position={[0.11, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.14, 0.14, 0.018, 18]} />
            <meshStandardMaterial color="#555c68" metalness={0.85} roughness={0.3} />
          </mesh>
        </group>

        {/* Drive Chain */}
        <mesh position={[0.115, 0.42, 0.42]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[0.018, 0.035, 0.68]} />
          <meshStandardMaterial color="#2a2d34" metalness={0.8} roughness={0.4} />
        </mesh>

        {/* Rear Swingarm & Mono-Shock */}
        <mesh position={[0.125, 0.39, 0.44]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[0.055, 0.085, 0.64]} />
          <meshStandardMaterial color="#8d95a3" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[-0.125, 0.39, 0.44]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[0.055, 0.085, 0.64]} />
          <meshStandardMaterial color="#8d95a3" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.58, 0.31]} rotation={[0.45, 0, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.34, 10]} />
          <meshStandardMaterial color="#ff3b30" metalness={0.45} roughness={0.32} />
        </mesh>

        {/* === CHASSIS, ENGINE & SWEPT EXHAUST === */}
        <mesh position={[0, 0.47, 0.02]} castShadow>
          <boxGeometry args={[0.32, 0.32, 0.46]} />
          <meshStandardMaterial color="#2a2e36" metalness={0.78} roughness={0.36} />
        </mesh>
        {/* Cylinder Head & Crankcase Cover */}
        <mesh position={[0, 0.64, -0.1]} rotation={[0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.22, 0.18, 0.2]} />
          <meshStandardMaterial color="#969ea8" metalness={0.8} roughness={0.32} />
        </mesh>
        <mesh position={[0.17, 0.43, 0.04]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.11, 0.11, 0.04, 14]} />
          <meshStandardMaterial color="#3c424d" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* Sump / Skid Plate */}
        <mesh position={[0, 0.28, -0.06]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.28, 0.06, 0.44]} />
          <meshStandardMaterial color="#a4acb8" metalness={0.85} roughness={0.28} />
        </mesh>
        {/* Frame Rails */}
        <mesh position={[0, 0.68, 0.04]} rotation={[-0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.28, 0.13, 0.8]} />
          <meshStandardMaterial color="#1f2329" metalness={0.7} roughness={0.35} />
        </mesh>
        {/* Swept Titanium Exhaust Header + High-Mount Muffler */}
        <mesh position={[0.18, 0.48, 0.05]} rotation={[0.42, 0.06, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.56, 8]} />
          <meshStandardMaterial color="#b89f7d" metalness={0.9} roughness={0.24} />
        </mesh>
        <mesh position={[0.2, 0.62, 0.56]} rotation={[0.24, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.58, 12]} />
          <meshStandardMaterial color="#c0c8d4" metalness={0.92} roughness={0.18} />
        </mesh>

        {/* === SCULPTED TANK, RADIATOR SHROUDS & SEAT === */}
        <mesh position={[0, 0.85, -0.14]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.35, 0.22, 0.52]} />
          <meshStandardMaterial color={color} metalness={0.42} roughness={0.22} />
        </mesh>
        {/* Radiator Shrouds */}
        <mesh position={[0.19, 0.72, -0.28]} rotation={[0.18, 0.12, 0]} castShadow>
          <boxGeometry args={[0.05, 0.26, 0.44]} />
          <meshStandardMaterial color={color} metalness={0.42} roughness={0.22} />
        </mesh>
        <mesh position={[-0.19, 0.72, -0.28]} rotation={[0.18, -0.12, 0]} castShadow>
          <boxGeometry args={[0.05, 0.26, 0.44]} />
          <meshStandardMaterial color={color} metalness={0.42} roughness={0.22} />
        </mesh>

        {/* Grippy Rally Seat */}
        <mesh position={[0, 0.79, 0.3]} rotation={[-0.08, 0, 0]} castShadow>
          <boxGeometry args={[0.26, 0.1, 0.54]} />
          <meshStandardMaterial color="#18191d" roughness={0.88} />
        </mesh>
        {/* Rear Tail Fender */}
        <mesh position={[0, 0.83, 0.72]} rotation={[-0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.22, 0.06, 0.46]} />
          <meshStandardMaterial color={color} metalness={0.4} roughness={0.28} />
        </mesh>

        {/* Tail / Brake Light */}
        <mesh position={[0, 0.81, 0.94]}>
          <boxGeometry args={[0.16, 0.055, 0.05]} />
          <meshStandardMaterial
            ref={brakeLightMatRef}
            color="#ff1a1a"
            emissive="#ff1100"
            emissiveIntensity={1.2}
          />
        </mesh>

        {/* === FRONT FORK, HANDGUARDS, HEADLIGHT & FRONT WHEEL === */}
        <group ref={frontForkRef} position={[0, 0.78, -0.52]}>
          {/* Inverted Gold USD Fork Tubes */}
          <mesh position={[-0.12, -0.2, -0.1]} rotation={[0.38, 0, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.025, 0.72, 10]} />
            <meshStandardMaterial color="#d4af37" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0.12, -0.2, -0.1]} rotation={[0.38, 0, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.025, 0.72, 10]} />
            <meshStandardMaterial color="#d4af37" metalness={0.88} roughness={0.2} />
          </mesh>

          {/* High Front Mudguard / Beak */}
          <mesh position={[0, -0.02, -0.28]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.18, 0.04, 0.44]} />
            <meshStandardMaterial color={color} metalness={0.4} roughness={0.25} />
          </mesh>

          {/* Rally Nose & Number Plate */}
          <mesh position={[0, 0.11, -0.12]} rotation={[0.32, 0, 0]} castShadow>
            <boxGeometry args={[0.28, 0.24, 0.28]} />
            <meshStandardMaterial color={color} metalness={0.42} roughness={0.22} />
          </mesh>

          {/* Tinted Rally Windscreen */}
          <mesh position={[0, 0.27, -0.08]} rotation={[-0.6, 0, 0]}>
            <boxGeometry args={[0.24, 0.22, 0.025]} />
            <meshStandardMaterial
              color="#0c1218"
              transparent
              opacity={0.75}
              metalness={0.85}
              roughness={0.1}
            />
          </mesh>

          {/* Wide Handlebars, Grips, Levers & Side Mirrors */}
          <mesh position={[0, 0.16, 0.04]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.68, 8]} />
            <meshStandardMaterial color="#252930" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[-0.31, 0.16, 0.04]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 0.12, 8]} />
            <meshStandardMaterial color="#111" roughness={0.9} />
          </mesh>
          <mesh position={[0.31, 0.16, 0.04]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 0.12, 8]} />
            <meshStandardMaterial color="#111" roughness={0.9} />
          </mesh>
          {/* Brake & Clutch Levers */}
          <mesh position={[-0.28, 0.15, -0.02]} rotation={[0, 0.2, 0]}>
            <boxGeometry args={[0.12, 0.012, 0.018]} />
            <meshStandardMaterial color="#b8c0cc" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.28, 0.15, -0.02]} rotation={[0, -0.2, 0]}>
            <boxGeometry args={[0.12, 0.012, 0.018]} />
            <meshStandardMaterial color="#b8c0cc" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Side Mirrors */}
          <mesh position={[-0.3, 0.24, 0.02]} rotation={[0, 0, 0.35]}>
            <cylinderGeometry args={[0.008, 0.008, 0.16, 6]} />
            <meshStandardMaterial color="#181a1f" metalness={0.7} />
          </mesh>
          <mesh position={[-0.35, 0.31, 0.03]} rotation={[0, 0.15, 0]}>
            <boxGeometry args={[0.1, 0.06, 0.025]} />
            <meshStandardMaterial color="#181a1f" roughness={0.4} />
          </mesh>
          <mesh position={[0.3, 0.24, 0.02]} rotation={[0, 0, -0.35]}>
            <cylinderGeometry args={[0.008, 0.008, 0.16, 6]} />
            <meshStandardMaterial color="#181a1f" metalness={0.7} />
          </mesh>
          <mesh position={[0.35, 0.31, 0.03]} rotation={[0, -0.15, 0]}>
            <boxGeometry args={[0.1, 0.06, 0.025]} />
            <meshStandardMaterial color="#181a1f" roughness={0.4} />
          </mesh>
          {/* Digital TFT Instrument Cluster */}
          <mesh position={[0, 0.21, -0.03]} rotation={[-0.55, 0, 0]}>
            <boxGeometry args={[0.12, 0.065, 0.02]} />
            <meshStandardMaterial color="#0b121c" emissive="#1a3b5c" emissiveIntensity={0.6} />
          </mesh>

          {/* Front Amber Turn Indicators */}
          <mesh position={[-0.18, 0.09, -0.22]}>
            <boxGeometry args={[0.055, 0.025, 0.03]} />
            <meshStandardMaterial color="#ff9900" emissive="#ff7700" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0.18, 0.09, -0.22]}>
            <boxGeometry args={[0.055, 0.025, 0.03]} />
            <meshStandardMaterial color="#ff9900" emissive="#ff7700" emissiveIntensity={0.8} />
          </mesh>

          {/* LED Headlight Assembly */}
          <mesh position={[0, 0.09, -0.26]}>
            <boxGeometry args={[0.18, 0.09, 0.04]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#eef7ff"
              emissiveIntensity={3.2}
            />
          </mesh>

          {isPlayer && (
            <>
              <spotLight
                ref={spotLightRef}
                position={[0, 0.12, -0.32]}
                angle={0.58}
                penumbra={0.65}
                intensity={headlightIntensity}
                distance={65}
                decay={1.4}
                color="#eef6ff"
              />
              <object3D ref={spotTargetRef} position={[0, -0.8, -18]} />
            </>
          )}

          {/* Front Wheel */}
          <group position={[0, -0.45, -0.22]}>
            <group ref={frontWheelRef}>
              <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
                <torusGeometry args={[0.27, 0.088, 14, 28]} />
                <meshStandardMaterial color="#181a1d" roughness={0.9} />
              </mesh>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((lug) => {
                const a = (lug * Math.PI) / 4;
                return (
                  <mesh
                    key={`flug-${lug}`}
                    position={[0, Math.cos(a) * 0.355, Math.sin(a) * 0.355]}
                    rotation={[a, 0, 0]}
                  >
                    <boxGeometry args={[0.14, 0.028, 0.04]} />
                    <meshStandardMaterial color="#111316" roughness={0.95} />
                  </mesh>
                );
              })}
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.195, 0.195, 0.12, 18]} />
                <meshStandardMaterial color="#252930" metalness={0.85} roughness={0.22} />
              </mesh>
              {[0, 1, 2, 3].map((s) => (
                <mesh key={s} rotation={[(s * Math.PI) / 4, 0, 0]}>
                  <boxGeometry args={[0.13, 0.37, 0.024]} />
                  <meshStandardMaterial color="#9aa3b2" metalness={0.88} roughness={0.2} />
                </mesh>
              ))}
            </group>
            {/* Front Brake Disc */}
            <mesh position={[-0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.155, 0.155, 0.02, 18]} />
              <meshStandardMaterial color="#b8c0cc" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
        </group>

        {/* === ARTICULATED HUMAN RIDER === */}
        <group position={[0, 0.84, 0.24]}>
          {/* Pelvis / Racing Pants */}
          <mesh position={[0, 0.05, 0]} castShadow>
            <boxGeometry args={[0.3, 0.14, 0.25]} />
            <meshStandardMaterial color={suitColor} roughness={0.72} />
          </mesh>

          {/* Left Leg: Thigh + Knee Guard + Shin + MX Boot */}
          <group position={[-0.17, -0.02, -0.04]}>
            <mesh position={[0, -0.08, -0.08]} rotation={[0.95, 0, 0.15]} castShadow>
              <capsuleGeometry args={[0.068, 0.22, 6, 10]} />
              <meshStandardMaterial color={suitColor} roughness={0.72} />
            </mesh>
            {/* Knee Pad */}
            <mesh position={[-0.02, -0.15, -0.2]} castShadow>
              <sphereGeometry args={[0.068, 10, 10]} />
              <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            {/* Shin / MX Boot */}
            <mesh position={[-0.02, -0.28, -0.1]} rotation={[-0.25, 0, 0]} castShadow>
              <capsuleGeometry args={[0.058, 0.24, 6, 10]} />
              <meshStandardMaterial color="#141518" roughness={0.7} />
            </mesh>
            <mesh position={[-0.02, -0.4, -0.14]} castShadow>
              <boxGeometry args={[0.095, 0.09, 0.22]} />
              <meshStandardMaterial color="#101114" roughness={0.8} />
            </mesh>
          </group>

          {/* Right Leg: Thigh + Knee Guard + Shin + MX Boot */}
          <group position={[0.17, -0.02, -0.04]}>
            <mesh position={[0, -0.08, -0.08]} rotation={[0.95, 0, -0.15]} castShadow>
              <capsuleGeometry args={[0.068, 0.22, 6, 10]} />
              <meshStandardMaterial color={suitColor} roughness={0.72} />
            </mesh>
            <mesh position={[0.02, -0.15, -0.2]} castShadow>
              <sphereGeometry args={[0.068, 10, 10]} />
              <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            <mesh position={[0.02, -0.28, -0.1]} rotation={[-0.25, 0, 0]} castShadow>
              <capsuleGeometry args={[0.058, 0.24, 6, 10]} />
              <meshStandardMaterial color="#141518" roughness={0.7} />
            </mesh>
            <mesh position={[0.02, -0.4, -0.14]} castShadow>
              <boxGeometry args={[0.095, 0.09, 0.22]} />
              <meshStandardMaterial color="#101114" roughness={0.8} />
            </mesh>
          </group>

          {/* Leaning Rider Upper Body */}
          <group ref={riderTorsoRef} position={[0, 0.12, 0]}>
            {/* Torso / Armored Jersey */}
            <mesh position={[0, 0.22, -0.13]} rotation={[-0.65, 0, 0]} castShadow>
              <capsuleGeometry args={[0.145, 0.32, 8, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.62} />
            </mesh>
            {/* Back Armor / Spine Protector */}
            <mesh position={[0, 0.25, -0.05]} rotation={[-0.65, 0, 0]} castShadow>
              <boxGeometry args={[0.16, 0.34, 0.06]} />
              <meshStandardMaterial color="#272b33" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.25, -0.02]} rotation={[-0.65, 0, 0]}>
              <boxGeometry args={[0.07, 0.32, 0.03]} />
              <meshStandardMaterial color={color} roughness={0.35} />
            </mesh>

            {/* Shoulder Pads */}
            <mesh position={[-0.18, 0.34, -0.22]} castShadow>
              <sphereGeometry args={[0.078, 10, 10]} />
              <meshStandardMaterial color={color} roughness={0.4} />
            </mesh>
            <mesh position={[0.18, 0.34, -0.22]} castShadow>
              <sphereGeometry args={[0.078, 10, 10]} />
              <meshStandardMaterial color={color} roughness={0.4} />
            </mesh>

            {/* Left Arm: Upper Arm + Elbow + Forearm + Glove */}
            <mesh position={[-0.22, 0.24, -0.31]} rotation={[0.95, 0.18, 0.22]} castShadow>
              <capsuleGeometry args={[0.05, 0.2, 6, 8]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[-0.27, 0.16, -0.43]} rotation={[1.35, 0.12, 0.08]} castShadow>
              <capsuleGeometry args={[0.044, 0.2, 6, 8]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[-0.31, 0.12, -0.52]} castShadow>
              <sphereGeometry args={[0.048, 8, 8]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>

            {/* Right Arm: Upper Arm + Elbow + Forearm + Glove */}
            <mesh position={[0.22, 0.24, -0.31]} rotation={[0.95, -0.18, -0.22]} castShadow>
              <capsuleGeometry args={[0.05, 0.2, 6, 8]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[0.27, 0.16, -0.43]} rotation={[1.35, -0.12, -0.08]} castShadow>
              <capsuleGeometry args={[0.044, 0.2, 6, 8]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[0.31, 0.12, -0.52]} castShadow>
              <sphereGeometry args={[0.048, 8, 8]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>

            {/* Neck Collar */}
            <mesh position={[0, 0.39, -0.3]} rotation={[-0.4, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.09, 0.08, 10]} />
              <meshStandardMaterial color="#181a1f" roughness={0.7} />
            </mesh>

            {/* Motocross / Rally Helmet with Peak, Chin Guard & Goggles */}
            <group ref={riderHeadRef} position={[0, 0.47, -0.34]}>
              {/* Main Helmet Shell */}
              <mesh castShadow>
                <sphereGeometry args={[0.145, 16, 16]} />
                <meshStandardMaterial
                  color={helmetColor}
                  metalness={0.35}
                  roughness={0.18}
                />
              </mesh>
              {/* Helmet Racing Stripe */}
              <mesh position={[0, 0.08, 0.02]}>
                <boxGeometry args={[0.05, 0.16, 0.25]} />
                <meshStandardMaterial color={color} roughness={0.3} />
              </mesh>
              {/* Sun Peak / Visor */}
              <mesh position={[0, 0.11, -0.14]} rotation={[0.25, 0, 0]} castShadow>
                <boxGeometry args={[0.2, 0.025, 0.16]} />
                <meshStandardMaterial color={color} roughness={0.35} />
              </mesh>
              {/* Chin Guard */}
              <mesh position={[0, -0.065, -0.12]} rotation={[0.2, 0, 0]} castShadow>
                <boxGeometry args={[0.19, 0.09, 0.12]} />
                <meshStandardMaterial color={helmetColor} roughness={0.25} />
              </mesh>
              {/* Reflective Goggles / Visor */}
              <mesh position={[0, 0.02, -0.125]} rotation={[0.1, 0, 0]}>
                <boxGeometry args={[0.21, 0.075, 0.07]} />
                <meshStandardMaterial
                  color="#102030"
                  metalness={0.95}
                  roughness={0.05}
                  envMapIntensity={2.0}
                />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
