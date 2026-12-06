"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Selective 3D: a slowly turning gold star-and-ring emblem with drifting
 * particles. Lazy-loaded, decorative only (aria-hidden), and skipped
 * entirely when the user prefers reduced motion.
 */
function Star() {
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    const spikes = 5, outer = 1, inner = 0.42;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 });
  }, []);
  useFrame((state, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.45;
    ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.08;
  });
  return (
    <group ref={ref}>
      <mesh geometry={geo} position={[0, 0, -0.11]}>
        <meshStandardMaterial color="#e8bc60" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh rotation={[0, 0, 0]}>
        <torusGeometry args={[1.55, 0.045, 24, 120]} />
        <meshStandardMaterial color="#c8993a" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Particles({ count = 220 }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 9;
      p[i * 3 + 1] = (Math.random() - 0.5) * 6;
      p[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    return p;
  }, [count]);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.03;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#e8bc60" transparent opacity={0.75} sizeAttenuation />
    </points>
  );
}

export default function Emblem3D() {
  return (
    <div className="absolute inset-0" aria-hidden>
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} color="#fff3d6" />
        <pointLight position={[-4, -2, 3]} intensity={18} color="#1e7d40" />
        <Star />
        <Particles />
      </Canvas>
    </div>
  );
}
