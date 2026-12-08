import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { SimQualityGate } from '@/components/sim3d/SimQualityGate';

export type PcrThermalStage = 'denaturation' | 'annealing' | 'extension';

interface MolecularBio3DSceneProps {
  simulationType: 'replication' | 'transcription' | 'translation' | 'pcr';
  time?: number;
  speed: number;
  isPlaying?: boolean;
  peptideLength?: number;
  pcrCycles?: number;
  pcrStage?: PcrThermalStage;
  cameraPreset: 'system' | 'fork' | 'ribosome' | 'helix';
  cameraTrigger?: number;
}

const BASE_COLORS: Record<string, string> = {
  A: '#f43f5e', // أدينين - أحمر وردي ساطع
  T: '#3b82f6', // ثايمين - أزرق ساطع
  G: '#10b981', // جوانين - زمردي ساطع
  C: '#f59e0b', // سيتوزين - كهرماني ساطع
  U: '#ec4899', // يوراسيل - وردي فاقع
};

const COMPLEMENT: Record<string, string> = {
  A: 'T',
  T: 'A',
  G: 'C',
  C: 'G',
};

const DNA_SEQUENCE = [
  'A', 'T', 'G', 'C', 'A', 'A', 'T', 'C', 'G', 'G',
  'A', 'T', 'C', 'G', 'T', 'A', 'C', 'G', 'A', 'T',
];

/** أنبوب سلس يربط قائمة نقاط ثلاثية الأبعاد (هيكل السكر والفوسفات) */
const BackboneTube: React.FC<{
  points: THREE.Vector3[];
  radius?: number;
  color?: string;
  emissive?: string;
}> = ({ points, radius = 0.14, color = '#818cf8', emissive = '#4f46e5' }) => {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, Math.max(32, points.length * 6), radius, 12, false);
  }, [points, radius]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshPhysicalMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={0.35}
        roughness={0.22}
        metalness={0.18}
        clearcoat={0.7}
      />
    </mesh>
  );
};

/** حلزون الحمض النووي المزدوج ثلاثي الأبعاد مع شريطين سلسين وروابط هيدروجينية */
const DoubleHelix3D: React.FC<{
  length?: number;
  isPlaying?: boolean;
  speed?: number;
  initialRotationY?: number;
  radius?: number;
  stepY?: number;
}> = ({
  length = 16,
  isPlaying = true,
  speed = 1,
  initialRotationY = 0,
  radius = 1.65,
  stepY = 0.62,
}) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!isPlaying || !groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.45 * speed;
  });

  const { pairs, strand1Points, strand2Points } = useMemo(() => {
    const pList: Array<{
      y: number;
      angle: number;
      x1: number;
      z1: number;
      x2: number;
      z2: number;
      base1: string;
      base2: string;
      hBonds: number;
    }> = [];
    const s1: THREE.Vector3[] = [];
    const s2: THREE.Vector3[] = [];

    for (let i = 0; i < length; i++) {
      const y = (i - (length - 1) / 2) * stepY;
      const angle = i * 0.52;
      const x1 = Math.cos(angle) * radius;
      const z1 = Math.sin(angle) * radius;
      const x2 = -x1;
      const z2 = -z1;
      const b1 = DNA_SEQUENCE[i % DNA_SEQUENCE.length];
      const b2 = COMPLEMENT[b1];
      const hBonds = b1 === 'G' || b1 === 'C' ? 3 : 2;
      pList.push({ y, angle, x1, z1, x2, z2, base1: b1, base2: b2, hBonds });
      s1.push(new THREE.Vector3(x1, y, z1));
      s2.push(new THREE.Vector3(x2, y, z2));
    }
    return { pairs: pList, strand1Points: s1, strand2Points: s2 };
  }, [length, radius, stepY]);

  return (
    <group ref={groupRef} rotation={[0, initialRotationY, 0]}>
      {/* شريطا السكر والفوسفات الحلزونيان */}
      <BackboneTube points={strand1Points} radius={0.14} color="#8b5cf6" emissive="#6d28d9" />
      <BackboneTube points={strand2Points} radius={0.14} color="#38bdf8" emissive="#0284c7" />

      {pairs.map((p, i) => (
        <group key={i} position={[0, p.y, 0]}>
          {/* مجموعات الفوسفات اللامعة */}
          <mesh position={[p.x1, 0, p.z1]}>
            <sphereGeometry args={[0.21, 16, 16]} />
            <meshPhysicalMaterial
              color="#a78bfa"
              emissive="#7c3aed"
              emissiveIntensity={0.35}
              roughness={0.2}
              clearcoat={0.8}
            />
          </mesh>
          <mesh position={[p.x2, 0, p.z2]}>
            <sphereGeometry args={[0.21, 16, 16]} />
            <meshPhysicalMaterial
              color="#7dd3fc"
              emissive="#0ea5e9"
              emissiveIntensity={0.35}
              roughness={0.2}
              clearcoat={0.8}
            />
          </mesh>

          {/* القاعدة النيتروجينية الأولى */}
          <mesh
            position={[p.x1 * 0.56, 0, p.z1 * 0.56]}
            rotation={[0, -p.angle, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.11, 0.11, radius * 0.78, 12]} />
            <meshPhysicalMaterial
              color={BASE_COLORS[p.base1]}
              emissive={BASE_COLORS[p.base1]}
              emissiveIntensity={0.3}
              roughness={0.25}
              clearcoat={0.5}
            />
          </mesh>

          {/* القاعدة النيتروجينية الثانية المكملة */}
          <mesh
            position={[p.x2 * 0.56, 0, p.z2 * 0.56]}
            rotation={[0, -p.angle, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.11, 0.11, radius * 0.78, 12]} />
            <meshPhysicalMaterial
              color={BASE_COLORS[p.base2]}
              emissive={BASE_COLORS[p.base2]}
              emissiveIntensity={0.3}
              roughness={0.25}
              clearcoat={0.5}
            />
          </mesh>

          {/* نقاط الروابط الهيدروجينية في المنتصف (2 للأدينين-ثايمين، 3 للجوانين-سيتوزين) */}
          {Array.from({ length: p.hBonds }).map((_, bi) => {
            const offset = (bi - (p.hBonds - 1) / 2) * 0.14;
            return (
              <mesh key={bi} position={[0, offset, 0]}>
                <sphereGeometry args={[0.065, 10, 10]} />
                <meshStandardMaterial
                  color="#e0f2fe"
                  emissive="#38bdf8"
                  emissiveIntensity={0.9}
                />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

/** مجسم عضوي منحوت لإنزيم البوليميراز بدلاً من المكعب البسيط */
const PolymeraseComplex: React.FC<{
  color: string;
  emissive: string;
  accentColor: string;
  scale?: number;
}> = ({ color, emissive, accentColor, scale = 1 }) => (
  <group scale={scale}>
    {/* الفص الرئيس (الكف) */}
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[0.78, 24, 24]} />
      <meshPhysicalMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={0.4}
        roughness={0.2}
        metalness={0.15}
        clearcoat={0.8}
        transparent
        opacity={0.92}
      />
    </mesh>
    {/* فص الأصابع */}
    <mesh position={[0.58, 0.32, 0.18]}>
      <sphereGeometry args={[0.52, 20, 20]} />
      <meshPhysicalMaterial
        color={accentColor}
        emissive={emissive}
        emissiveIntensity={0.45}
        roughness={0.25}
        clearcoat={0.7}
      />
    </mesh>
    {/* فص الإبهام */}
    <mesh position={[-0.55, -0.25, 0.25]}>
      <sphereGeometry args={[0.46, 20, 20]} />
      <meshPhysicalMaterial
        color={accentColor}
        emissive={emissive}
        emissiveIntensity={0.35}
        roughness={0.25}
        clearcoat={0.7}
      />
    </mesh>
    {/* حلقة توجيه مضيئة حول الموقع النشط */}
    <mesh rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[0.88, 0.08, 12, 32]} />
      <meshStandardMaterial
        color="#e0f2fe"
        emissive={accentColor}
        emissiveIntensity={0.8}
      />
    </mesh>
  </group>
);

/** شوكة تضاعف الحمض النووي ثلاثية الأبعاد (الهيليكاز السداسي + الشريط القائد + قطع أوكازاكي) */
const ReplicationFork3D: React.FC<{ isPlaying: boolean; speed: number }> = ({ isPlaying, speed }) => {
  const helicaseRef = useRef<THREE.Group>(null);
  const leadingPolyRef = useRef<THREE.Group>(null);
  const laggingPolyRef = useRef<THREE.Group>(null);
  const freeNucRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    elapsedRef.current += delta * speed;
    const t = elapsedRef.current;

    if (helicaseRef.current) {
      helicaseRef.current.rotation.x += delta * 1.4 * speed;
    }
    if (leadingPolyRef.current) {
      leadingPolyRef.current.position.x = -2.8 + Math.sin(t * 1.6) * 0.55;
      leadingPolyRef.current.position.y = 2.05 + Math.cos(t * 1.6) * 0.08;
    }
    if (laggingPolyRef.current) {
      laggingPolyRef.current.position.x = -3.4 + Math.cos(t * 1.4) * 0.45;
      laggingPolyRef.current.position.y = -2.05 + Math.sin(t * 1.4) * 0.08;
    }
    if (freeNucRef.current) {
      freeNucRef.current.children.forEach((child, idx) => {
        child.position.y += Math.sin(t * 2 + idx * 1.5) * 0.004;
        child.rotation.z += delta * 0.8 * speed;
      });
    }
  });

  // مسارات الأشرطة المفصولة (الشريط القالب العلوي والسفلي + الأشرطة الجديدة المكملة)
  const {
    upperTemplatePts,
    upperNewPts,
    lowerTemplatePts,
    okazaki1Pts,
    okazaki2Pts,
    upperBases,
    lowerBases,
  } = useMemo(() => {
    const uTemp: THREE.Vector3[] = [];
    const uNew: THREE.Vector3[] = [];
    const lTemp: THREE.Vector3[] = [];
    const o1: THREE.Vector3[] = [];
    const o2: THREE.Vector3[] = [];
    const uBases: Array<{ x: number; y: number; b1: string; b2: string }> = [];
    const lBases: Array<{ x: number; y: number; b1: string; b2: string; synthesized: boolean }> = [];

    const steps = 10;
    for (let i = 0; i < steps; i++) {
      const f = i / (steps - 1); // 0 عند الهيليكاز -> 1 نحو اليسار
      const x = -0.35 - f * 6.2;
      const spread = 0.75 + Math.pow(f, 0.7) * 1.95;

      uTemp.push(new THREE.Vector3(x, spread, 0));
      uNew.push(new THREE.Vector3(x, spread - 0.85, 0.15));
      lTemp.push(new THREE.Vector3(x, -spread, 0));

      const bTop = DNA_SEQUENCE[i % DNA_SEQUENCE.length];
      const bBot = COMPLEMENT[bTop];

      if (i >= 1) {
        uBases.push({ x, y: spread, b1: bTop, b2: COMPLEMENT[bTop] });
      }
      // قطعتا أوكازاكي منفصلتان على الشريط المتلكئ مع فجوة واضحة بينهما
      const inO1 = i >= 1 && i <= 4;
      const inO2 = i >= 6 && i <= 9;
      if (inO1) o1.push(new THREE.Vector3(x, -spread + 0.85, 0.15));
      if (inO2) o2.push(new THREE.Vector3(x, -spread + 0.85, 0.15));

      if (i >= 1) {
        lBases.push({ x, y: -spread, b1: bBot, b2: COMPLEMENT[bBot], synthesized: inO1 || inO2 });
      }
    }

    return {
      upperTemplatePts: uTemp,
      upperNewPts: uNew,
      lowerTemplatePts: lTemp,
      okazaki1Pts: o1,
      okazaki2Pts: o2,
      upperBases: uBases,
      lowerBases: lBases,
    };
  }, []);

  return (
    <group position={[0.4, 0.25, 0]}>
      {/* الحلزون المزدوج الأصلي الداخل من اليمين */}
      <group position={[3.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <DoubleHelix3D length={12} isPlaying={isPlaying} speed={speed} radius={1.45} stepY={0.58} />
      </group>

      {/* إنزيم الهيليكاز السداسي الدوار عند شوكة التضاعف */}
      <group ref={helicaseRef} position={[0, 0, 0]}>
        {/* حلقة مركزية مضيئة */}
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[1.38, 0.22, 16, 40]} />
          <meshPhysicalMaterial
            color="#06b6d4"
            emissive="#0891b2"
            emissiveIntensity={0.55}
            roughness={0.2}
            metalness={0.25}
            clearcoat={0.8}
          />
        </mesh>
        {/* 6 وحدات بروتينية سداسية تشكل حلقة الهيليكاز */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const angle = (i / 6) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[0, Math.cos(angle) * 1.42, Math.sin(angle) * 1.42]}
            >
              <sphereGeometry args={[0.46, 20, 20]} />
              <meshPhysicalMaterial
                color={i % 2 === 0 ? '#22d3ee' : '#0ea5e9'}
                emissive="#06b6d4"
                emissiveIntensity={0.45}
                roughness={0.18}
                metalness={0.2}
                clearcoat={0.85}
              />
            </mesh>
          );
        })}
      </group>

      <Html position={[0, 2.55, 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
        <div className="px-2.5 py-1 rounded-full bg-cyan-950/90 border border-cyan-400 text-xs text-cyan-100 font-bold whitespace-nowrap shadow-lg select-none">
          🌀 إنزيم الهيليكاز (فك الالتفاف)
        </div>
      </Html>

      {/* الشريط القائد العلوي (القالب + الشريط الجديد المتواصل) */}
      <BackboneTube points={upperTemplatePts} radius={0.12} color="#8b5cf6" emissive="#6d28d9" />
      <BackboneTube points={upperNewPts} radius={0.11} color="#34d399" emissive="#059669" />

      {upperBases.map((b, idx) => (
        <group key={`u-${idx}`} position={[b.x, b.y, 0]}>
          {/* قاعدة الشريط القالب */}
          <mesh position={[0, -0.22, 0.04]}>
            <cylinderGeometry args={[0.08, 0.08, 0.42, 10]} />
            <meshPhysicalMaterial
              color={BASE_COLORS[b.b1]}
              emissive={BASE_COLORS[b.b1]}
              emissiveIntensity={0.35}
              roughness={0.25}
            />
          </mesh>
          {/* القاعدة المكملة على الشريط الجديد */}
          <mesh position={[0, -0.62, 0.11]}>
            <cylinderGeometry args={[0.08, 0.08, 0.4, 10]} />
            <meshPhysicalMaterial
              color={BASE_COLORS[b.b2]}
              emissive={BASE_COLORS[b.b2]}
              emissiveIntensity={0.4}
              roughness={0.25}
            />
          </mesh>
        </group>
      ))}

      {/* إنزيم بوليميراز الدنا على الشريط القائد */}
      <group ref={leadingPolyRef} position={[-2.8, 2.05, 0.15]}>
        <PolymeraseComplex color="#a855f7" emissive="#7e22ce" accentColor="#d8b4fe" scale={0.92} />
        <Html position={[0, 1.45, 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
          <div className="px-2.5 py-1 rounded-full bg-purple-950/90 border border-purple-400 text-xs text-purple-100 font-bold whitespace-nowrap shadow-lg select-none">
            🧬 بوليميراز الدنا (الشريط القائد)
          </div>
        </Html>
      </group>

      {/* الشريط المتلكئ السفلي (القالب + قطعتا أوكازاكي متقطعتان) */}
      <BackboneTube points={lowerTemplatePts} radius={0.12} color="#38bdf8" emissive="#0284c7" />
      <BackboneTube points={okazaki1Pts} radius={0.11} color="#fbbf24" emissive="#d97706" />
      <BackboneTube points={okazaki2Pts} radius={0.11} color="#fbbf24" emissive="#d97706" />

      {lowerBases.map((b, idx) => (
        <group key={`l-${idx}`} position={[b.x, b.y, 0]}>
          <mesh position={[0, 0.22, 0.04]}>
            <cylinderGeometry args={[0.08, 0.08, 0.42, 10]} />
            <meshPhysicalMaterial
              color={BASE_COLORS[b.b1]}
              emissive={BASE_COLORS[b.b1]}
              emissiveIntensity={0.35}
              roughness={0.25}
            />
          </mesh>
          {b.synthesized && (
            <mesh position={[0, 0.62, 0.11]}>
              <cylinderGeometry args={[0.08, 0.08, 0.4, 10]} />
              <meshPhysicalMaterial
                color={BASE_COLORS[b.b2]}
                emissive={BASE_COLORS[b.b2]}
                emissiveIntensity={0.4}
                roughness={0.25}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* إنزيم بناء قطع أوكازاكي على الشريط المتلكئ */}
      <group ref={laggingPolyRef} position={[-3.4, -2.05, 0.15]}>
        <PolymeraseComplex color="#f59e0b" emissive="#b45309" accentColor="#fde68a" scale={0.86} />
        <Html position={[0, -1.4, 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
          <div className="px-2.5 py-1 rounded-full bg-amber-950/90 border border-amber-400 text-xs text-amber-100 font-bold whitespace-nowrap shadow-lg select-none">
            قطع أوكازاكي (الشريط المتلكئ)
          </div>
        </Html>
      </group>

      {/* نيوكليوتيدات حرة تطفو بالقرب من شوكة التضاعف */}
      <group ref={freeNucRef}>
        {[
          { pos: [-5.4, 0.4, 1.3] as [number, number, number], base: 'A' },
          { pos: [-4.6, -0.5, 1.5] as [number, number, number], base: 'G' },
          { pos: [-1.8, 0.3, 1.6] as [number, number, number], base: 'C' },
          { pos: [-2.4, -0.4, -1.2] as [number, number, number], base: 'T' },
        ].map((n, i) => (
          <group key={i} position={n.pos}>
            <mesh>
              <sphereGeometry args={[0.18, 14, 14]} />
              <meshPhysicalMaterial
                color={BASE_COLORS[n.base]}
                emissive={BASE_COLORS[n.base]}
                emissiveIntensity={0.55}
                roughness={0.2}
                clearcoat={0.8}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** النسخ الجيني ثلاثي الأبعاد (فقاعة النسخ + إنزيم بوليميراز الرنا + شريط الرنا المرسال) */
const Transcription3D: React.FC<{ isPlaying: boolean; speed: number }> = ({ isPlaying, speed }) => {
  const mrnaBeadsRef = useRef<Array<THREE.Mesh | null>>([]);
  const enzymeRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  const mrnaBases = ['A', 'U', 'G', 'C', 'A', 'U', 'C', 'G', 'U', 'A'];

  const { upperBubblePts, lowerBubblePts, mrnaCurvePts } = useMemo(() => {
    const uPts: THREE.Vector3[] = [];
    const lPts: THREE.Vector3[] = [];
    const mPts: THREE.Vector3[] = [];

    for (let i = -6; i <= 6; i++) {
      const x = i * 0.85;
      const bubble = Math.exp(-(i * i) / 7) * 1.85;
      uPts.push(new THREE.Vector3(x, 0.55 + bubble, Math.sin(i * 0.5) * 0.35));
      lPts.push(new THREE.Vector3(x, -0.55 - bubble, -Math.sin(i * 0.5) * 0.35));
    }
    for (let i = 0; i < mrnaBases.length; i++) {
      const f = i / (mrnaBases.length - 1);
      mPts.push(new THREE.Vector3(-0.5 - f * 5.2, -0.8 - Math.sin(f * Math.PI) * 1.6, 1.3 + f * 0.7));
    }
    return { upperBubblePts: uPts, lowerBubblePts: lPts, mrnaCurvePts: mPts };
  }, []);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    elapsedRef.current += delta * speed;
    const t = elapsedRef.current;

    if (enzymeRef.current) {
      const pulse = 1 + Math.sin(t * 2.2) * 0.035;
      enzymeRef.current.scale.setScalar(pulse);
    }

    mrnaBeadsRef.current.forEach((mesh, i) => {
      if (mesh) {
        mesh.position.y = mrnaCurvePts[i].y + Math.sin(i * 0.7 + t * 2.6) * 0.22;
      }
    });
  });

  return (
    <group position={[0.6, 0.4, 0]}>
      {/* فقاعة النسخ في الحمض النووي */}
      <BackboneTube points={upperBubblePts} radius={0.12} color="#8b5cf6" emissive="#6d28d9" />
      <BackboneTube points={lowerBubblePts} radius={0.12} color="#38bdf8" emissive="#0284c7" />

      {/* معقد إنزيم بوليميراز الرنا */}
      <group ref={enzymeRef} position={[0, 0, 0]}>
        <mesh>
          <sphereGeometry args={[2.1, 32, 32]} />
          <meshPhysicalMaterial
            color="#0284c7"
            emissive="#0369a1"
            emissiveIntensity={0.4}
            roughness={0.18}
            metalness={0.15}
            clearcoat={0.85}
            transparent
            opacity={0.78}
          />
        </mesh>
        <mesh position={[1.1, 0.65, 0.5]}>
          <sphereGeometry args={[1.15, 24, 24]} />
          <meshPhysicalMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.35}
            roughness={0.2}
            transparent
            opacity={0.7}
          />
        </mesh>
      </group>

      <Html position={[0, 3.05, 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
        <div className="px-3 py-1 rounded-full bg-sky-950/90 border border-sky-400 text-xs text-sky-100 font-bold shadow-lg whitespace-nowrap select-none">
          🔬 إنزيم بوليميراز الرنا
        </div>
      </Html>

      {/* شريط الرنا المرسال الأحادي الخارج من الإنزيم مع قواعد اليوراسيل الوردية */}
      <BackboneTube points={mrnaCurvePts} radius={0.1} color="#f472b6" emissive="#db2777" />
      {mrnaCurvePts.map((pt, i) => {
        const b = mrnaBases[i];
        return (
          <mesh
            key={i}
            ref={(el) => {
              mrnaBeadsRef.current[i] = el;
            }}
            position={[pt.x, pt.y, pt.z]}
          >
            <sphereGeometry args={[0.25, 16, 16]} />
            <meshPhysicalMaterial
              color={BASE_COLORS[b]}
              emissive={BASE_COLORS[b]}
              emissiveIntensity={0.45}
              roughness={0.2}
              clearcoat={0.8}
            />
          </mesh>
        );
      })}

      <Html position={[-3.2, -3.0, 1.6]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
        <div className="px-2.5 py-1 rounded-full bg-pink-950/90 border border-pink-400 text-xs text-pink-100 font-bold whitespace-nowrap shadow-lg select-none">
          شريط الرنا المرسال (يحتوي اليوراسيل)
        </div>
      </Html>
    </group>
  );
};

/** الترجمة ثلاثية الأبعاد (الريبوسوم + شريط الرنا المرسال + الرنا الناقل + سلسلة عديد الببتيد المتنامية) */
const Translation3D: React.FC<{ isPlaying: boolean; speed: number; peptideLength: number }> = ({
  isPlaying,
  speed,
  peptideLength,
}) => {
  const mrnaGroupRef = useRef<THREE.Group>(null);
  const trnaRef = useRef<THREE.Group>(null);
  const peptideRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  const mrnaRibbonPts = useMemo(() => {
    return [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => new THREE.Vector3(i * 0.95, 0, 0));
  }, []);

  // عدد كرات الببتيد المرئية يتصاعد ديناميكياً مع peptideLength (من 4 حتى 22 كرة ملتفة)
  const visibleBeads = Math.min(22, Math.max(4, Math.round((peptideLength / 45) * 22)));

  const peptidePts = useMemo(() => {
    return Array.from({ length: visibleBeads }, (_, i) => {
      const y = i * 0.34;
      const r = 0.62 + Math.min(0.45, i * 0.025);
      return new THREE.Vector3(Math.sin(i * 0.78) * r, y, Math.cos(i * 0.78) * r);
    });
  }, [visibleBeads]);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    elapsedRef.current += delta * speed;
    const t = elapsedRef.current;

    if (mrnaGroupRef.current) {
      const animOffset = (t * 0.75) % 1;
      mrnaGroupRef.current.position.x = -animOffset * 0.95;
    }
    if (trnaRef.current) {
      trnaRef.current.position.y = 0.25 + Math.sin(t * 2.5) * 0.25;
      trnaRef.current.rotation.z = Math.sin(t * 1.8) * 0.12;
    }
    if (peptideRef.current) {
      peptideRef.current.rotation.y = Math.sin(t * 0.9) * 0.28;
    }
  });

  const aminoColors = ['#f43f5e', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

  return (
    <group position={[0, -0.8, 0]}>
      {/* الوحدة الكبرى للريبوسوم */}
      <group position={[0, 1.15, 0]}>
        <mesh>
          <sphereGeometry args={[2.05, 32, 32]} />
          <meshPhysicalMaterial
            color="#8b5cf6"
            emissive="#5b21b6"
            emissiveIntensity={0.35}
            roughness={0.25}
            clearcoat={0.7}
            transparent
            opacity={0.88}
          />
        </mesh>
        <mesh position={[-1.2, -0.2, 0.3]}>
          <sphereGeometry args={[1.1, 24, 24]} />
          <meshPhysicalMaterial color="#a78bfa" emissive="#6d28d9" emissiveIntensity={0.3} roughness={0.3} />
        </mesh>
        <mesh position={[1.25, -0.15, 0.2]}>
          <sphereGeometry args={[1.05, 24, 24]} />
          <meshPhysicalMaterial color="#7c3aed" emissive="#4c1d95" emissiveIntensity={0.3} roughness={0.3} />
        </mesh>
      </group>

      {/* الوحدة الصغرى للريبوسوم */}
      <mesh position={[0, -1.45, 0]} scale={[1.25, 0.85, 1]}>
        <sphereGeometry args={[1.55, 28, 28]} />
        <meshPhysicalMaterial
          color="#c084fc"
          emissive="#7e22ce"
          emissiveIntensity={0.35}
          roughness={0.25}
          clearcoat={0.7}
          transparent
          opacity={0.9}
        />
      </mesh>

      <Html position={[2.8, 1.7, 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
        <div className="px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400 text-xs text-purple-100 font-bold shadow-lg whitespace-nowrap select-none">
          🏭 معقد الريبوسوم
        </div>
      </Html>

      {/* جزيء الرنا الناقل الحامل للحمض الأميني */}
      <group ref={trnaRef} position={[0.4, 0.25, 1.45]}>
        <mesh>
          <capsuleGeometry args={[0.22, 0.95, 12, 16]} />
          <meshPhysicalMaterial
            color="#2dd4bf"
            emissive="#0d9488"
            emissiveIntensity={0.45}
            roughness={0.2}
            clearcoat={0.8}
          />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <sphereGeometry args={[0.28, 16, 16]} />
          <meshPhysicalMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.5} roughness={0.2} />
        </mesh>
      </group>

      {/* شريط الرنا المرسال يمر عبر أخدود الريبوسوم */}
      <group ref={mrnaGroupRef} position={[0, -0.35, 1.85]}>
        <BackboneTube points={mrnaRibbonPts} radius={0.09} color="#f472b6" emissive="#db2777" />
        {mrnaRibbonPts.map((pt, i) => {
          const b = ['A', 'U', 'G', 'C', 'A', 'U', 'C', 'G', 'A'][i];
          return (
            <mesh key={i} position={[pt.x, 0.16, 0]}>
              <sphereGeometry args={[0.22, 14, 14]} />
              <meshPhysicalMaterial
                color={BASE_COLORS[b]}
                emissive={BASE_COLORS[b]}
                emissiveIntensity={0.45}
                roughness={0.2}
              />
            </mesh>
          );
        })}
      </group>

      {/* سلسلة عديد الببتيد المتنامية */}
      <group ref={peptideRef} position={[0, 2.8, 0]}>
        <BackboneTube points={peptidePts} radius={0.09} color="#34d399" emissive="#059669" />
        {peptidePts.map((pt, i) => (
          <mesh key={i} position={[pt.x, pt.y, pt.z]}>
            <sphereGeometry args={[0.32, 18, 18]} />
            <meshPhysicalMaterial
              color={aminoColors[i % aminoColors.length]}
              emissive={aminoColors[i % aminoColors.length]}
              emissiveIntensity={0.4}
              roughness={0.18}
              clearcoat={0.85}
            />
          </mesh>
        ))}
        <Html position={[0, Math.min(5.2, visibleBeads * 0.34 + 0.8), 0]} center distanceFactor={15} style={{ pointerEvents: 'none' }}>
          <div className="px-2.5 py-1 rounded-full bg-emerald-950/90 border border-emerald-400 text-xs text-emerald-100 font-bold whitespace-nowrap shadow-lg select-none">
            سلسلة عديد الببتيد ({peptideLength} حمض أميني)
          </div>
        </Html>
      </group>
    </group>
  );
};

/** تفاعل البلمرة المتسلسل ثلاثي الأبعاد مع محاكاة الدورات الحرارية وانفصال الأشرطة */
const PCR3D: React.FC<{ isPlaying: boolean; speed: number; pcrStage: PcrThermalStage }> = ({
  isPlaying,
  speed,
  pcrStage,
}) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const leftStrandRef = useRef<THREE.Group>(null);
  const rightStrandRef = useRef<THREE.Group>(null);
  const taq1Ref = useRef<THREE.Group>(null);
  const taq2Ref = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);

  const stageConfig = {
    denaturation: {
      label: '🔥 مرحلة التمسخ الحراري (95 °م) — انفصال شريطي الدنا',
      ringColor: '#ef4444',
      emissive: '#dc2626',
      targetSpread: 2.9,
      showPrimers: false,
      showTaq: false,
    },
    annealing: {
      label: '❄️ مرحلة ارتباط البادئات (55 °م) — تثبيت البادئات',
      ringColor: '#38bdf8',
      emissive: '#0284c7',
      targetSpread: 2.4,
      showPrimers: true,
      showTaq: false,
    },
    extension: {
      label: '🧬 مرحلة الامتداد (72 °م) — بناء الشريطين بإنزيم تاك',
      ringColor: '#10b981',
      emissive: '#059669',
      targetSpread: 1.9,
      showPrimers: true,
      showTaq: true,
    },
  }[pcrStage];

  useFrame((_, delta) => {
    if (isPlaying) {
      elapsedRef.current += delta * speed;
    }
    const t = elapsedRef.current;

    if (ringRef.current && isPlaying) {
      ringRef.current.rotation.z += delta * 0.45 * speed;
    }
    if (leftStrandRef.current) {
      leftStrandRef.current.position.x = THREE.MathUtils.lerp(
        leftStrandRef.current.position.x,
        -stageConfig.targetSpread,
        0.08
      );
    }
    if (rightStrandRef.current) {
      rightStrandRef.current.position.x = THREE.MathUtils.lerp(
        rightStrandRef.current.position.x,
        stageConfig.targetSpread,
        0.08
      );
    }
    if (taq1Ref.current) {
      taq1Ref.current.position.y = Math.sin(t * 1.5) * 2.4;
    }
    if (taq2Ref.current) {
      taq2Ref.current.position.y = Math.cos(t * 1.5) * 2.4;
    }
  });

  return (
    <group position={[0, 0.2, 0]}>
      {/* هالة الدورة الحرارية يتغير لونها حسب درجة الحرارة */}
      <mesh ref={ringRef} position={[0, 0, -2.5]}>
        <torusGeometry args={[5.1, 0.1, 12, 64]} />
        <meshStandardMaterial
          color={stageConfig.ringColor}
          emissive={stageConfig.emissive}
          emissiveIntensity={0.85}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* الشريط الأول المنفصل مع البادئ وإنزيم تاك */}
      <group ref={leftStrandRef} position={[-2.2, 0, 0]}>
        <DoubleHelix3D
          length={12}
          isPlaying={isPlaying}
          speed={speed * 0.6}
          initialRotationY={0}
          radius={1.15}
          stepY={0.54}
        />
        {stageConfig.showPrimers && (
          <mesh position={[1.25, -2.2, 0.4]}>
            <capsuleGeometry args={[0.16, 0.9, 8, 12]} />
            <meshPhysicalMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.65} />
          </mesh>
        )}
        {stageConfig.showTaq && (
          <group ref={taq1Ref} position={[1.4, 0, 0.4]}>
            <PolymeraseComplex color="#10b981" emissive="#047857" accentColor="#6ee7b7" scale={0.7} />
          </group>
        )}
      </group>

      {/* الشريط الثاني المنفصل مع البادئ وإنزيم تاك */}
      <group ref={rightStrandRef} position={[2.2, 0, 0]}>
        <DoubleHelix3D
          length={12}
          isPlaying={isPlaying}
          speed={speed * 0.6}
          initialRotationY={1.4}
          radius={1.15}
          stepY={0.54}
        />
        {stageConfig.showPrimers && (
          <mesh position={[-1.25, 2.2, 0.4]}>
            <capsuleGeometry args={[0.16, 0.9, 8, 12]} />
            <meshPhysicalMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.65} />
          </mesh>
        )}
        {stageConfig.showTaq && (
          <group ref={taq2Ref} position={[-1.4, 0, 0.4]}>
            <PolymeraseComplex color="#10b981" emissive="#047857" accentColor="#6ee7b7" scale={0.7} />
          </group>
        )}
      </group>

      <Html position={[0, 4.2, 0]} center distanceFactor={16} style={{ pointerEvents: 'none' }}>
        <div className="px-3 py-1 rounded-full bg-slate-950/90 border border-emerald-400 text-xs text-slate-100 font-bold shadow-lg whitespace-nowrap select-none">
          {stageConfig.label}
        </div>
      </Html>
    </group>
  );
};

// وحدة تحكم الكاميرا — تنتقل فقط عند تغيير المنظور وتترك التحكم فوراً للمستخدم عند السحب أو التكبير
const CameraPresetController: React.FC<{ preset: string; trigger?: number }> = ({ preset, trigger = 0 }) => {
  const { camera, gl } = useThree();
  const prevKeyRef = useRef<string>(`${preset}:${trigger}`);
  const isTransitioningRef = useRef<boolean>(false);
  const targetPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.2, 15.5));
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    const key = `${preset}:${trigger}`;
    if (prevKeyRef.current !== key) {
      prevKeyRef.current = key;
      isTransitioningRef.current = true;

      if (preset === 'system') {
        targetPosRef.current.set(0, 1.2, 15.5);
        lookTargetRef.current.set(0, 0, 0);
      } else if (preset === 'fork') {
        targetPosRef.current.set(-1.5, 0.8, 10.5);
        lookTargetRef.current.set(-1.2, 0.2, 0);
      } else if (preset === 'ribosome') {
        targetPosRef.current.set(0, 1.2, 11.5);
        lookTargetRef.current.set(0, 0.6, 0);
      } else if (preset === 'helix') {
        targetPosRef.current.set(3.8, 0.3, 9.5);
        lookTargetRef.current.set(3.2, 0.2, 0);
      }
    }
  }, [preset, trigger]);

  useEffect(() => {
    const dom = gl.domElement;
    const cancelTransition = () => {
      isTransitioningRef.current = false;
    };

    dom.addEventListener('wheel', cancelTransition, { passive: true });
    dom.addEventListener('pointerdown', cancelTransition, { passive: true });
    dom.addEventListener('touchstart', cancelTransition, { passive: true });

    return () => {
      dom.removeEventListener('wheel', cancelTransition);
      dom.removeEventListener('pointerdown', cancelTransition);
      dom.removeEventListener('touchstart', cancelTransition);
    };
  }, [gl]);

  useFrame((state) => {
    const orbitControls = (state as any).controls;
    if (orbitControls && orbitControls.state !== -1) {
      isTransitioningRef.current = false;
    }

    if (!isTransitioningRef.current) return;

    camera.position.lerp(targetPosRef.current, 0.08);

    if (orbitControls?.target) {
      orbitControls.target.lerp(lookTargetRef.current, 0.08);
      orbitControls.update();
    } else {
      camera.lookAt(lookTargetRef.current);
    }

    const posDone = camera.position.distanceTo(targetPosRef.current) < 0.05;
    const targetDone = !orbitControls?.target || orbitControls.target.distanceTo(lookTargetRef.current) < 0.05;

    if (posDone && targetDone) {
      camera.position.copy(targetPosRef.current);
      if (orbitControls?.target) {
        orbitControls.target.copy(lookTargetRef.current);
        orbitControls.update();
      }
      isTransitioningRef.current = false;
    }
  });

  return null;
};

const Molecular2DFallback: React.FC<{
  simulationType: 'replication' | 'transcription' | 'translation' | 'pcr';
  peptideLength: number;
  pcrCycles: number;
}> = ({ simulationType, peptideLength, pcrCycles }) => {
  const titleMap = {
    replication: 'مخطط ثنائي الأبعاد: تضاعف الحمض النووي (شوكة التضاعف)',
    transcription: 'مخطط ثنائي الأبعاد: النسخ الجيني وإنتاج الرنا المرسال',
    translation: `مخطط ثنائي الأبعاد: الترجمة في الريبوسوم (${peptideLength} حمض أميني)`,
    pcr: `مخطط ثنائي الأبعاد: تفاعل البلمرة المتسلسل (${pcrCycles} دورة حرارية)`,
  };

  return (
    <div
      dir="rtl"
      className="w-full h-full flex flex-col items-center justify-center p-6 bg-slate-950 text-slate-100 text-center gap-3"
    >
      <svg viewBox="0 0 320 120" className="w-full max-w-md h-auto" aria-hidden="true">
        <path
          d="M 20 35 Q 80 10, 140 60 T 260 35 T 300 60"
          fill="none"
          stroke="#8b5cf6"
          strokeWidth="4"
        />
        <path
          d="M 20 85 Q 80 110, 140 60 T 260 85 T 300 60"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="4"
        />
        {[50, 90, 180, 220, 260].map((x, idx) => (
          <line
            key={x}
            x1={x}
            y1="38"
            x2={x}
            y2="82"
            stroke={['#f43f5e', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'][idx]}
            strokeWidth="3"
          />
        ))}
      </svg>
      <p className="text-sm font-bold">{titleMap[simulationType]}</p>
      <p className="text-xs text-slate-300 max-w-md">
        تم تفعيل العرض الثنائي الأبعاد تلقائياً لعدم توفر تسريع الرسوميات ثلاثية الأبعاد على هذا الجهاز.
      </p>
    </div>
  );
};

export const MolecularBio3DScene: React.FC<MolecularBio3DSceneProps> = ({
  simulationType,
  speed,
  isPlaying = true,
  peptideLength = 6,
  pcrCycles = 10,
  pcrStage = 'denaturation',
  cameraPreset,
  cameraTrigger = 0,
}) => {
  return (
    <div data-preserve-dark className="w-full h-full relative bg-[#080f1e] overflow-hidden">
      <SimQualityGate
        fallback={
          <Molecular2DFallback
            simulationType={simulationType}
            peptideLength={peptideLength}
            pcrCycles={pcrCycles}
          />
        }
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.2, 15.5], fov: 46 }}
          gl={{ antialias: true, alpha: false, powerPreference: 'default' }}
        >
          <color attach="background" args={['#080f1e']} />
          <fog attach="fog" args={['#080f1e', 22, 42]} />

          {/* إضاءة استوديو متعددة الاتجاهات لإبراز المجسمات والألوان الجزيئية */}
          <ambientLight intensity={0.85} />
          <hemisphereLight args={['#bae6fd', '#1e1b4b', 0.9]} />
          <directionalLight position={[10, 14, 14]} intensity={1.8} color="#ffffff" />
          <pointLight position={[-10, 6, 8]} intensity={1.3} color="#38bdf8" />
          <pointLight position={[8, -8, 10]} intensity={0.9} color="#c084fc" />

          {/* جزيئات خلوية دقيقة في الخلفية */}
          <Sparkles
            count={40}
            scale={[18, 12, 10]}
            size={1.8}
            speed={isPlaying ? 0.3 * speed : 0}
            opacity={0.4}
            color="#38bdf8"
          />

          <CameraPresetController preset={cameraPreset} trigger={cameraTrigger} />
          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.06}
            maxDistance={32}
            minDistance={4}
            enableZoom={true}
          />

          {/* العرض الديناميكي حسب العملية المختارة */}
          {simulationType === 'replication' && (
            <ReplicationFork3D isPlaying={isPlaying} speed={speed} />
          )}

          {simulationType === 'transcription' && (
            <Transcription3D isPlaying={isPlaying} speed={speed} />
          )}

          {simulationType === 'translation' && (
            <Translation3D
              isPlaying={isPlaying}
              speed={speed}
              peptideLength={peptideLength}
            />
          )}

          {simulationType === 'pcr' && (
            <PCR3D isPlaying={isPlaying} speed={speed} pcrStage={pcrStage} />
          )}
        </Canvas>
      </SimQualityGate>
    </div>
  );
};

export default MolecularBio3DScene;
