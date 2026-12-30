import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

/**
 * Detailed procedural 3D Sportbike + Seated Rider
 * Supports wheel rotation, steering fork angle, lean angle, suspension pitch,
 * dynamic brake light, and real SpotLight headlight illuminating the road ahead.
 */
export default function MotorcycleModel({
  color = '#ff9500',
  helmetColor = '#f5f5f7',
  suitColor = '#141418',
  isPlayer = false,
  headlightIntensity = 42,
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
  const brakeLightMatRef = useRef();
  const spotLightRef = useRef();
  const spotTargetRef = useRef();

  useEffect(() => {
    if (spotLightRef.current && spotTargetRef.current) {
      spotLightRef.current.target = spotTargetRef.current;
    }
  }, []);

  // Expose refs for parent useFrame updates without React re-renders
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
      frontForkRef.current.rotation.y = steer * 0.45;
    }
    if (frontWheelRef.current) {
      frontWheelRef.current.rotation.x = wheelRot;
    }
    if (rearWheelRef.current) {
      rearWheelRef.current.rotation.x = wheelRot;
    }
    if (riderTorsoRef.current) {
      // Rider leans slightly further into the turn than the chassis
      riderTorsoRef.current.rotation.z = lean * 0.28;
    }
    if (brakeLightMatRef.current) {
      brakeLightMatRef.current.emissiveIntensity = braking ? 5.5 : 1.3;
    }
  };

  // Attach updater to the group's userData so parent useFrame can call it
  return (
    <group
      ref={(node) => {
        if (node) node.userData.updateVisuals = () => localUpdateRef.current?.();
      }}
    >
      <group ref={leanGroupRef} position={[0, 0, 0]}>
        {/* === REAR WHEEL & SWINGARM === */}
        <group position={[0, 0.34, 0.72]}>
          <group ref={rearWheelRef}>
            {/* Tire */}
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <torusGeometry args={[0.28, 0.1, 14, 28]} />
              <meshStandardMaterial color="#16181c" roughness={0.85} />
            </mesh>
            {/* Rim */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.2, 0.2, 0.14, 16]} />
              <meshStandardMaterial color="#2c3038" metalness={0.8} roughness={0.25} />
            </mesh>
            {/* Spokes */}
            {[0, 1, 2].map((s) => (
              <mesh key={s} rotation={[(s * Math.PI) / 3, 0, 0]}>
                <boxGeometry args={[0.15, 0.38, 0.03]} />
                <meshStandardMaterial color="#8d95a3" metalness={0.85} roughness={0.2} />
              </mesh>
            ))}
          </group>
          {/* Rear Brake Disc */}
          <mesh position={[-0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 0.02, 16]} />
            <meshStandardMaterial color="#a8b0bc" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Rear Swingarm & Mono-shock Suspension */}
        <mesh position={[0.12, 0.38, 0.44]} rotation={[0.15, 0, 0]} castShadow>
          <boxGeometry args={[0.06, 0.08, 0.62]} />
          <meshStandardMaterial color="#2c3038" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[-0.12, 0.38, 0.44]} rotation={[0.15, 0, 0]} castShadow>
          <boxGeometry args={[0.06, 0.08, 0.62]} />
          <meshStandardMaterial color="#2c3038" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Suspension Spring */}
        <mesh position={[0, 0.56, 0.32]} rotation={[0.45, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.32, 10]} />
          <meshStandardMaterial color="#ff3b30" metalness={0.4} roughness={0.35} />
        </mesh>

        {/* === CHASSIS, ENGINE & EXHAUST === */}
        {/* Engine Block */}
        <mesh position={[0, 0.46, 0.02]} castShadow>
          <boxGeometry args={[0.34, 0.34, 0.48]} />
          <meshStandardMaterial color="#252830" metalness={0.75} roughness={0.4} />
        </mesh>
        {/* Frame Rails */}
        <mesh position={[0, 0.66, 0.05]} rotation={[-0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.28, 0.14, 0.78]} />
          <meshStandardMaterial color="#1f2329" metalness={0.7} roughness={0.35} />
        </mesh>
        {/* Exhaust Muffler */}
        <mesh position={[0.2, 0.38, 0.58]} rotation={[0.16, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.62, 12]} />
          <meshStandardMaterial color="#b4bcc8" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* === FUEL TANK & FAIRINGS === */}
        {/* Fuel Tank */}
        <mesh position={[0, 0.84, -0.14]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.36, 0.24, 0.56]} />
          <meshStandardMaterial color={color} metalness={0.45} roughness={0.22} />
        </mesh>
        {/* Side Fairings */}
        <mesh position={[0.18, 0.62, -0.28]} rotation={[0.2, 0.1, 0]} castShadow>
          <boxGeometry args={[0.05, 0.32, 0.58]} />
          <meshStandardMaterial color={color} metalness={0.45} roughness={0.22} />
        </mesh>
        <mesh position={[-0.18, 0.62, -0.28]} rotation={[0.2, -0.1, 0]} castShadow>
          <boxGeometry args={[0.05, 0.32, 0.58]} />
          <meshStandardMaterial color={color} metalness={0.45} roughness={0.22} />
        </mesh>

        {/* Seat & Tail Section */}
        <mesh position={[0, 0.77, 0.32]} rotation={[-0.08, 0, 0]} castShadow>
          <boxGeometry args={[0.28, 0.1, 0.52]} />
          <meshStandardMaterial color="#18191d" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.8, 0.68]} rotation={[-0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.24, 0.12, 0.44]} />
          <meshStandardMaterial color={color} metalness={0.45} roughness={0.25} />
        </mesh>

        {/* Tail / Brake Light */}
        <mesh position={[0, 0.82, 0.9]}>
          <boxGeometry args={[0.18, 0.06, 0.05]} />
          <meshStandardMaterial
            ref={brakeLightMatRef}
            color="#ff1a1a"
            emissive="#ff1100"
            emissiveIntensity={1.3}
          />
        </mesh>

        {/* === FRONT FORK, STEERING, HEADLIGHT & FRONT WHEEL === */}
        <group ref={frontForkRef} position={[0, 0.76, -0.52]}>
          {/* Left & Right Telescopic Fork Tubes */}
          <mesh position={[-0.12, -0.2, -0.1]} rotation={[0.38, 0, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.025, 0.68, 10]} />
            <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0.12, -0.2, -0.1]} rotation={[0.38, 0, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.025, 0.68, 10]} />
            <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.2} />
          </mesh>

          {/* Front Nose Cowl */}
          <mesh position={[0, 0.08, -0.12]} rotation={[0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.3, 0.24, 0.36]} />
            <meshStandardMaterial color={color} metalness={0.45} roughness={0.22} />
          </mesh>

          {/* Tinted Windshield */}
          <mesh position={[0, 0.24, -0.08]} rotation={[-0.65, 0, 0]}>
            <boxGeometry args={[0.26, 0.22, 0.025]} />
            <meshStandardMaterial
              color="#0b1016"
              transparent
              opacity={0.72}
              metalness={0.8}
              roughness={0.1}
            />
          </mesh>

          {/* Handlebars & Grips */}
          <mesh position={[0, 0.14, 0.04]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.62, 8]} />
            <meshStandardMaterial color="#20242a" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[-0.29, 0.14, 0.04]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.024, 0.024, 0.12, 8]} />
            <meshStandardMaterial color="#111" roughness={0.9} />
          </mesh>
          <mesh position={[0.29, 0.14, 0.04]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.024, 0.024, 0.12, 8]} />
            <meshStandardMaterial color="#111" roughness={0.9} />
          </mesh>

          {/* Headlight Lens */}
          <mesh position={[0, 0.06, -0.3]}>
            <boxGeometry args={[0.2, 0.09, 0.04]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#e8f4ff"
              emissiveIntensity={3.5}
            />
          </mesh>

          {/* Real SpotLight Headlight (Player gets full shadow-free road beam; AI gets lighter glow) */}
          {isPlayer && (
            <>
              <spotLight
                ref={spotLightRef}
                position={[0, 0.12, -0.35]}
                angle={0.58}
                penumbra={0.65}
                intensity={headlightIntensity}
                distance={68}
                decay={1.4}
                color="#eef6ff"
              />
              <object3D ref={spotTargetRef} position={[0, -0.8, -18]} />
            </>
          )}

          {/* Front Wheel */}
          <group position={[0, -0.44, -0.22]}>
            <group ref={frontWheelRef}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <torusGeometry args={[0.26, 0.085, 14, 28]} />
                <meshStandardMaterial color="#16181c" roughness={0.85} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.19, 0.19, 0.12, 16]} />
                <meshStandardMaterial color="#2c3038" metalness={0.8} roughness={0.25} />
              </mesh>
              {[0, 1, 2].map((s) => (
                <mesh key={s} rotation={[(s * Math.PI) / 3, 0, 0]}>
                  <boxGeometry args={[0.13, 0.35, 0.025]} />
                  <meshStandardMaterial color="#8d95a3" metalness={0.85} roughness={0.2} />
                </mesh>
              ))}
            </group>
          </group>
        </group>

        {/* === HUMAN RIDER === */}
        <group position={[0, 0.82, 0.24]}>
          {/* Pelvis / Seat Contact */}
          <mesh position={[0, 0.05, 0]} castShadow>
            <boxGeometry args={[0.28, 0.14, 0.24]} />
            <meshStandardMaterial color={suitColor} roughness={0.7} />
          </mesh>

          {/* Left & Right Legs + Boots on Footpegs */}
          <mesh position={[-0.17, -0.14, -0.06]} rotation={[0.55, 0, 0.12]} castShadow>
            <capsuleGeometry args={[0.065, 0.3, 6, 10]} />
            <meshStandardMaterial color={suitColor} roughness={0.7} />
          </mesh>
          <mesh position={[0.17, -0.14, -0.06]} rotation={[0.55, 0, -0.12]} castShadow>
            <capsuleGeometry args={[0.065, 0.3, 6, 10]} />
            <meshStandardMaterial color={suitColor} roughness={0.7} />
          </mesh>
          <mesh position={[-0.19, -0.34, 0.04]} castShadow>
            <boxGeometry args={[0.09, 0.1, 0.2]} />
            <meshStandardMaterial color="#111" roughness={0.8} />
          </mesh>
          <mesh position={[0.19, -0.34, 0.04]} castShadow>
            <boxGeometry args={[0.09, 0.1, 0.2]} />
            <meshStandardMaterial color="#111" roughness={0.8} />
          </mesh>

          {/* Leaning Rider Upper Body */}
          <group ref={riderTorsoRef} position={[0, 0.12, 0]}>
            {/* Torso / Racing Jacket (tucked forward) */}
            <mesh position={[0, 0.22, -0.14]} rotation={[-0.68, 0, 0]} castShadow>
              <capsuleGeometry args={[0.14, 0.32, 8, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.6} />
            </mesh>
            {/* Racing Stripe on Back */}
            <mesh position={[0, 0.26, -0.08]} rotation={[-0.68, 0, 0]}>
              <boxGeometry args={[0.08, 0.32, 0.05]} />
              <meshStandardMaterial color={color} roughness={0.4} />
            </mesh>

            {/* Arms reaching to handlebars */}
            <mesh position={[-0.2, 0.2, -0.38]} rotation={[1.15, 0.15, 0.18]} castShadow>
              <capsuleGeometry args={[0.048, 0.34, 6, 8]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[0.2, 0.2, -0.38]} rotation={[1.15, -0.15, -0.18]} castShadow>
              <capsuleGeometry args={[0.048, 0.34, 6, 8]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>

            {/* Helmet & Tinted Visor */}
            <group position={[0, 0.44, -0.36]}>
              <mesh castShadow>
                <sphereGeometry args={[0.145, 16, 16]} />
                <meshStandardMaterial
                  color={helmetColor}
                  metalness={0.35}
                  roughness={0.18}
                />
              </mesh>
              {/* Helmet Visor */}
              <mesh position={[0, 0.01, -0.11]} rotation={[0.15, 0, 0]}>
                <boxGeometry args={[0.2, 0.085, 0.09]} />
                <meshStandardMaterial
                  color="#0a0d14"
                  metalness={0.9}
                  roughness={0.08}
                />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
