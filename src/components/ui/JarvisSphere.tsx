import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sphere, MeshDistortMaterial, Points, PointMaterial } from '@react-three/drei';
import * as THREE from 'three';

function SphereVisualizer() {
  const pointsRef = useRef<THREE.Points>(null);
  const sphereRef = useRef<THREE.Mesh>(null);
  
  // Create particles for the sphere
  const count = 1000;
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 1.5;
      const phi = Math.acos(-1 + (2 * i) / count);
      const theta = Math.sqrt(count * Math.PI) * phi;
      
      pos[i * 3] = radius * Math.cos(theta) * Math.sin(phi);
      pos[i * 3 + 1] = radius * Math.sin(theta) * Math.sin(phi);
      pos[i * 3 + 2] = radius * Math.cos(phi);
    }
    return pos;
  }, [count]);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    
    if (pointsRef.current) {
      pointsRef.current.rotation.y = time * 0.1;
      pointsRef.current.rotation.z = time * 0.05;
    }
    
    if (sphereRef.current) {
      sphereRef.current.rotation.y = -time * 0.05;
    }
  });

  return (
    <group>
      {/* Outer Glow Sphere */}
      <Float speed={2} rotationIntensity={1} floatIntensity={1}>
        <Sphere ref={sphereRef} args={[1.2, 64, 64]}>
          <MeshDistortMaterial
            color="#3b1d1d" // Mahogany-ish dark color
            emissive="#7c2d12"
            emissiveIntensity={0.5}
            distort={0.3}
            speed={4}
            roughness={0}
            metalness={1}
            transparent
            opacity={0.4}
          />
        </Sphere>
      </Float>

      {/* Point Cloud / Neural Grid */}
      <Points ref={pointsRef} positions={positions} stride={3}>
        <PointMaterial
          transparent
          color="#EADDC2" // Cream color
          size={0.015}
          sizeAttenuation={true}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </Points>

      {/* Core Core */}
      <Sphere args={[0.2, 32, 32]}>
        <meshBasicMaterial color="#EADDC2" transparent opacity={0.8} />
      </Sphere>

      {/* Orbits */}
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[Math.random() * Math.PI, Math.random() * Math.PI, 0]}>
          <mesh>
            <ringGeometry args={[1.6 + i * 0.05, 1.61 + i * 0.05, 64]} />
            <meshBasicMaterial color="#7c2d12" transparent opacity={0.1} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function JarvisSphere() {
  return (
    <div className="w-full h-full bg-black cursor-grab active:cursor-grabbing">
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
        <color attach="background" args={['#000000']} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#EADDC2" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#7c2d12" />
        <SphereVisualizer />
      </Canvas>
    </div>
  );
}
