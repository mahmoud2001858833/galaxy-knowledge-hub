import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Cylinder } from '@react-three/drei';
import * as THREE from 'three';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import { SimQualityGate, useSimQuality } from '@/components/sim3d/SimQualityGate';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import {
  Flame,
  Sparkles,
  RotateCcw,
  Play,
  Pause,
  Gauge,
  Activity,
  BookOpen,
  HelpCircle,
  RefreshCw,
  Layers,
} from 'lucide-react';
import { LiveAILabCoPilot } from '@/components/simulations/LiveAILabCoPilot';
import { LabChallengeEngine, type ChallengeDef } from '@/components/simulations/LabChallengeEngine';
import { labSound } from '@/utils/labAudio';

// ====================================================
// 3D MOLECULAR COLLISION SIMULATION ENGINE (InstancedMesh)
// ====================================================

interface Molecule3DData {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  isProduct: boolean;
}

const REACTANT_COLOR = new THREE.Color('#0ea5e9');
const PRODUCT_COLOR = new THREE.Color('#f43f5e');

const CollisionChamber3D: React.FC<{
  temperatureK: number;
  concentration: number;
  hasCatalyst: boolean;
  isPlaying: boolean;
  resetNonce: number;
  onReactionCount: (count: number) => void;
}> = ({ temperatureK, concentration, hasCatalyst, isPlaying, resetNonce, onReactionCount }) => {
  const containerRadius = 2.35;
  const containerHeight = 3.5;

  const totalCount = Math.min(80, Math.floor(concentration * 0.75) + 15);
  const instancedRef = useRef<THREE.InstancedMesh>(null);
  const catalystMeshRef = useRef<THREE.Mesh>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);
  const flashIntensityRef = useRef<number>(0);
  const lastReportedRef = useRef<number>(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpNormal = useMemo(() => new THREE.Vector3(), []);
  const tmpRelVel = useMemo(() => new THREE.Vector3(), []);

  const particlesRef = useRef<Molecule3DData[]>([]);

  // Re-initialize particles when concentration or resetNonce changes
  useEffect(() => {
    const list: Molecule3DData[] = [];
    const speedFactor = 1.6;
    for (let i = 0; i < totalCount; i++) {
      list.push({
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * (containerRadius * 1.35),
          (Math.random() - 0.5) * (containerHeight * 0.72),
          (Math.random() - 0.5) * (containerRadius * 1.35)
        ),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speedFactor,
          (Math.random() - 0.5) * speedFactor,
          (Math.random() - 0.5) * speedFactor
        ),
        isProduct: false,
      });
    }
    particlesRef.current = list;
    lastReportedRef.current = 0;
    onReactionCount(0);

    const mesh = instancedRef.current;
    if (mesh) {
      list.forEach((p, idx) => {
        dummy.position.copy(p.pos);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        mesh.setColorAt(idx, REACTANT_COLOR);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }, [totalCount, resetNonce, dummy, onReactionCount]);

  const activationThreshold = hasCatalyst ? 1.25 : 2.25;

  useFrame((state, delta) => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.04);

    if (catalystMeshRef.current && hasCatalyst) {
      (catalystMeshRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        0.45 + Math.sin(state.clock.elapsedTime * 3.5) * 0.2;
    }

    if (flashLightRef.current) {
      flashIntensityRef.current = Math.max(0, flashIntensityRef.current - dt * 4);
      flashLightRef.current.intensity = flashIntensityRef.current;
    }

    if (!isPlaying) return;

    const particles = particlesRef.current;
    const baseSpeed = Math.sqrt(temperatureK / 300);
    let productsNow = 0;
    let colorChanged = false;

    for (let i = 0; i < particles.length; i++) {
      const p1 = particles[i];
      p1.pos.addScaledVector(p1.vel, dt * baseSpeed * 1.85);

      const hDist = Math.hypot(p1.pos.x, p1.pos.z);
      if (hDist > containerRadius - 0.18) {
        const nx = p1.pos.x / hDist;
        const nz = p1.pos.z / hDist;
        const dot = p1.vel.x * nx + p1.vel.z * nz;
        p1.vel.x -= 2 * dot * nx;
        p1.vel.z -= 2 * dot * nz;
        p1.pos.x = nx * (containerRadius - 0.18);
        p1.pos.z = nz * (containerRadius - 0.18);
      }

      const floorY = -containerHeight / 2 + (hasCatalyst ? 0.42 : 0.2);
      if (p1.pos.y > containerHeight / 2 - 0.2) {
        p1.pos.y = containerHeight / 2 - 0.2;
        p1.vel.y = -Math.abs(p1.vel.y);
      } else if (p1.pos.y < floorY) {
        p1.pos.y = floorY;
        p1.vel.y = Math.abs(p1.vel.y);
        if (hasCatalyst && !p1.isProduct && Math.random() < 0.16) {
          p1.isProduct = true;
          colorChanged = true;
          flashIntensityRef.current = 1.8;
        }
      }

      for (let j = i + 1; j < particles.length; j++) {
        const p2 = particles[j];
        const distSq = p1.pos.distanceToSquared(p2.pos);
        if (distSq < 0.115 && distSq > 1e-6) {
          tmpNormal.subVectors(p1.pos, p2.pos).normalize();
          tmpRelVel.subVectors(p1.vel, p2.vel);
          const speed = tmpRelVel.length() * baseSpeed;

          p1.vel.addScaledVector(tmpNormal, 0.35);
          p2.vel.addScaledVector(tmpNormal, -0.35);

          if ((!p1.isProduct || !p2.isProduct) && speed > activationThreshold) {
            p1.isProduct = true;
            p2.isProduct = true;
            colorChanged = true;
            flashIntensityRef.current = 2.2;
            try {
              labSound.playLaserPulse(700);
            } catch {
              // ignore audio error
            }
          }
        }
      }

      if (p1.isProduct) productsNow++;

      dummy.position.copy(p1.pos);
      dummy.scale.setScalar(p1.isProduct ? 1.12 : 1.0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (colorChanged) {
        mesh.setColorAt(i, p1.isProduct ? PRODUCT_COLOR : REACTANT_COLOR);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (colorChanged && mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }

    if (productsNow !== lastReportedRef.current) {
      lastReportedRef.current = productsNow;
      onReactionCount(productsNow);
    }
  });

  return (
    <group position={[0, 0, 0]}>
      <pointLight ref={flashLightRef} color="#fbbf24" distance={5} intensity={0} />

      {/* 3D Glass Cylindrical Chamber */}
      <Cylinder args={[containerRadius, containerRadius, containerHeight, 28, 1, true]}>
        <meshStandardMaterial
          color="#cbd5e1"
          opacity={0.18}
          transparent
          roughness={0.12}
          metalness={0.1}
          side={THREE.DoubleSide}
        />
      </Cylinder>

      {/* Chamber Top & Bottom Metallic Caps */}
      <Cylinder args={[containerRadius + 0.1, containerRadius + 0.1, 0.15, 28]} position={[0, containerHeight / 2 + 0.08, 0]}>
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </Cylinder>
      <Cylinder args={[containerRadius + 0.1, containerRadius + 0.1, 0.15, 28]} position={[0, -containerHeight / 2 - 0.08, 0]}>
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </Cylinder>

      {/* Optional Platinum Catalyst Mesh at Bottom */}
      {hasCatalyst && (
        <mesh ref={catalystMeshRef} position={[0, -containerHeight / 2 + 0.25, 0]}>
          <cylinderGeometry args={[containerRadius - 0.1, containerRadius - 0.1, 0.24, 20]} />
          <meshStandardMaterial
            color="#10b981"
            emissive="#059669"
            emissiveIntensity={0.55}
            metalness={0.85}
            roughness={0.2}
            wireframe
          />
        </mesh>
      )}

      {/* Single-draw-call InstancedMesh for all Molecules */}
      <instancedMesh ref={instancedRef} key={totalCount} args={[undefined, undefined, totalCount]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshStandardMaterial roughness={0.25} metalness={0.2} />
      </instancedMesh>
    </group>
  );
};

// Inner adaptive 3D Canvas respecting SimQualityGate
const KineticsCanvas3D: React.FC<{
  temperature: number;
  concentration: number;
  hasCatalyst: boolean;
  isPlaying: boolean;
  resetNonce: number;
  onReactionCount: (count: number) => void;
}> = ({ temperature, concentration, hasCatalyst, isPlaying, resetNonce, onReactionCount }) => {
  const { quality } = useSimQuality();
  return (
    <Canvas
      dpr={quality === 'low' ? [1, 1] : [1, 1.5]}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ position: [0, 1.6, 6.4], fov: 45 }}
      className="w-full h-full block"
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[10, 15, 10]} intensity={1.25} />
      <pointLight position={[-10, -5, -5]} intensity={0.6} color="#38bdf8" />

      <CollisionChamber3D
        temperatureK={temperature}
        concentration={concentration}
        hasCatalyst={hasCatalyst}
        isPlaying={isPlaying}
        resetNonce={resetNonce}
        onReactionCount={onReactionCount}
      />

      <OrbitControls enablePan enableZoom enableRotate minDistance={3.2} maxDistance={14} />
    </Canvas>
  );
};

// Lightweight Interactive 2D Canvas Fallback (used automatically when WebGL is unavailable or on user toggle)
const KineticsCanvas2D: React.FC<{
  temperature: number;
  concentration: number;
  hasCatalyst: boolean;
  isPlaying: boolean;
  resetNonce: number;
  onReactionCount: (count: number) => void;
}> = ({ temperature, concentration, hasCatalyst, isPlaying, resetNonce, onReactionCount }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<{ x: number; y: number; vx: number; vy: number; isProduct: boolean }[]>([]);
  const totalCount = Math.min(80, Math.floor(concentration * 0.75) + 15);

  useEffect(() => {
    const arr = [];
    for (let i = 0; i < totalCount; i++) {
      arr.push({
        x: 40 + Math.random() * 520,
        y: 40 + Math.random() * 280,
        vx: (Math.random() - 0.5) * 140,
        vy: (Math.random() - 0.5) * 140,
        isProduct: false,
      });
    }
    particlesRef.current = arr;
    onReactionCount(0);
  }, [totalCount, resetNonce, onReactionCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let lastCount = -1;

    const step = (now: number) => {
      const dt = Math.min(0.04, Math.max(0, (now - last) / 1000));
      last = now;

      const W = canvas.width;
      const H = canvas.height;
      const speedScale = Math.sqrt(temperature / 300);
      const threshold = hasCatalyst ? 110 : 195;

      ctx.fillStyle = '#070b18';
      ctx.fillRect(0, 0, W, H);

      if (hasCatalyst) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.fillRect(10, H - 28, W - 20, 18);
        ctx.strokeStyle = '#10b981';
        ctx.strokeRect(10, H - 28, W - 20, 18);
      }

      const list = particlesRef.current;
      let prodCount = 0;
      const floorY = hasCatalyst ? H - 36 : H - 14;

      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (isPlaying && !document.hidden) {
          p.x += p.vx * dt * speedScale;
          p.y += p.vy * dt * speedScale;

          if (p.x < 14 || p.x > W - 14) {
            p.vx *= -1;
            p.x = Math.max(14, Math.min(W - 14, p.x));
          }
          if (p.y < 14) {
            p.vy = Math.abs(p.vy);
            p.y = 14;
          } else if (p.y > floorY) {
            p.vy = -Math.abs(p.vy);
            p.y = floorY;
            if (hasCatalyst && !p.isProduct && Math.random() < 0.16) {
              p.isProduct = true;
            }
          }

          for (let j = i + 1; j < list.length; j++) {
            const q = list[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            if (dx * dx + dy * dy < 256) {
              const relSpeed = Math.hypot(p.vx - q.vx, p.vy - q.vy) * speedScale;
              const tvx = p.vx;
              const tvy = p.vy;
              p.vx = q.vx;
              p.vy = q.vy;
              q.vx = tvx;
              q.vy = tvy;
              if ((!p.isProduct || !q.isProduct) && relSpeed > threshold) {
                p.isProduct = true;
                q.isProduct = true;
              }
            }
          }
        }

        if (p.isProduct) prodCount++;
        ctx.fillStyle = p.isProduct ? '#f43f5e' : '#0ea5e9';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.isProduct ? 7 : 6, 0, Math.PI * 2);
        ctx.fill();
      }

      if (prodCount !== lastCount) {
        lastCount = prodCount;
        onReactionCount(prodCount);
      }

      if (isPlaying) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [temperature, hasCatalyst, isPlaying, onReactionCount]);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={360}
      aria-label="محاكاة ثنائية الأبعاد لحجرة التصادمات الجزيئية"
      className="w-full h-full block object-contain bg-[#070b18]"
    />
  );
};

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizSlot {
  bankIndex: number;
  optionOrder: number[];
}

const KINETICS_QUIZ_BANK: QuizQuestion[] = [
  {
    id: 1,
    question: 'ما الدور الأساسي للعامل الحفاز في التفاعل الكيميائي؟',
    options: ['زيادة طاقة التنشيط', 'خفض طاقة التنشيط وتوفير مسار بديل للتفاعل', 'زيادة كمية النواتج النهائية فقط', 'تبريد المفاعل'],
    correctIndex: 1,
    explanation: 'العامل الحفاز يوفر مساراً بديلاً ذا طاقة تنشيط (Ea) أقل، مما يزيد نسبة التصادمات الفعالة وسرعة التفاعل دون أن يُستهلك.',
  },
  {
    id: 2,
    question: 'وفق نظرية التصادم، ما الشرطان الأساسيان لحدوث تصادم فعّال؟',
    options: ['السرعة العالية فقط', 'طاقة كافية (≥ Ea) والتوجيه الفراغي الصحيح', 'اللون المناسب والحرارة المنخفضة', 'وجود شحنات متماثلة'],
    correctIndex: 1,
    explanation: 'لتفكيك الروابط وتكوين النواتج يجب أن تمتلك الجزيئات طاقة حركية تفوق Ea وأن تتصادم بتوجيه هندسي مناسب.',
  },
  {
    id: 3,
    question: 'ماذا يحدث لسرعة التفاعل الكيميائي تقريباً عند رفع درجة الحرارة بمقدار 10°C؟',
    options: ['تتضاعف مرتين تقريباً', 'تنخفض إلى النصف', 'تبقى ثابتة دون تغيير', 'تتضاعف 100 مرة'],
    correctIndex: 0,
    explanation: 'كقاعدة تجريبية شائعة، زيادة 10°C تضاعف تقريباً عدد الجزيئات التي تمتلك طاقة تعادل أو تفوق طاقة التنشيط Ea.',
  },
  {
    id: 4,
    question: 'كيف تؤثر زيادة تركيز المواد المتفاعلة على سرعة التفاعل الكيميائي؟',
    options: ['تقلل عدد التصادمات الجزيئية', 'تخفض طاقة التنشيط Ea مباشرة', 'توقف التفاعل عند التركيزات العالية', 'تزيد تردد التصادمات في وحدة الحجم فتزداد سرعة التفاعل'],
    correctIndex: 3,
    explanation: 'زيادة التركيز تعني عدداً أكبر من الجزيئات في الحجم نفسه، ما يرفع تردد التصادمات الفعالة.',
  },
  {
    id: 5,
    question: 'في معادلة أرينيوس k = A · e^(-Ea / RT)، كيف يتأثر ثابت السرعة (k) عند انخفاض طاقة التنشيط (Ea) مع ثبات الحرارة؟',
    options: ['يزداد ثابت السرعة (k)', 'ينخفض ثابت السرعة (k)', 'يبقى ثابت السرعة دون تغيير', 'يصبح مساوياً للصفر'],
    correctIndex: 0,
    explanation: 'بما أن الأس (−Ea / RT) سالب، فإن تقليل Ea يجعل المقدار الأسي أكبر، فيزداد ثابت السرعة k.',
  },
  {
    id: 6,
    question: 'ما المقصود بطاقة التنشيط (Ea) في التفاعل الكيميائي؟',
    options: ['الطاقة الحرارية الناتجة بعد انتهاء التفاعل', 'متوسط طاقة الجزيئات عند الصفر المطلق', 'الحد الأدنى من الطاقة الحركية اللازم للجزيئات المتصادمة لبدء التفاعل', 'الطاقة التي يفقدها العامل الحفاز'],
    correctIndex: 2,
    explanation: 'طاقة التنشيط تمثل حاجز الطاقة الذي يجب أن تتجاوزه الجزيئات المتفاعلة لتكوين النواتج.',
  },
  {
    id: 7,
    question: 'ما الذي يميّز المركب النشط (الحالة الانتقالية) أثناء مسار التفاعل الكيميائي؟',
    options: ['مركب مستقر يبقى في الوعاء بعد التفاعل', 'تجمع جزيئي غير مستقر وعالي الطاقة يتكون لحظياً عند قمة حاجز Ea', 'مادة مضافة لتبريد المفاعل', 'الناتج النهائي الأقل طاقة'],
    correctIndex: 1,
    explanation: 'المركب النشط حالة وسيطة غير مستقرة تتكون في قمة منحنى طاقة التنشيط وتدوم لحظات قصيرة جداً.',
  },
  {
    id: 8,
    question: 'هل يُستهلك العامل الحفاز (مثل البلاتين) كيميائياً بنهاية التفاعل؟',
    options: ['نعم، يتحول بالكامل إلى نواتج', 'نعم، يُستهلك نصفه', 'لا، يخرج في نهاية التفاعل دون تغير كتلته أو تركيبه الكيميائي', 'يعتمد على لون الوعاء'],
    correctIndex: 2,
    explanation: 'يسهّل العامل الحفاز مسار التفاعل (مثل الامتزاز السطحي) ثم يُستعاد في النهاية دون استهلاك.',
  },
  {
    id: 9,
    question: 'أيّ من العوامل التالية لا يتغير عند إضافة عامل حفاز إلى تفاعل كيميائي؟',
    options: ['طاقة التنشيط (Ea)', 'سرعة الوصول إلى الاتزان', 'مسار التفاعل الميكانيكي', 'المحتوى الحراري للتفاعل (ΔH)'],
    correctIndex: 3,
    explanation: 'العامل الحفاز يخفض Ea ويسرّع التفاعل فقط، ولا يغيّر طاقة المتفاعلات أو النواتج فيبقى ΔH ثابتاً.',
  },
  {
    id: 10,
    question: 'وفق توزيع ماكسويل–بولتزمان، ما التأثير الأهم لرفع درجة الحرارة على سرعة التفاعل؟',
    options: ['زيادة نسبة الجزيئات التي تمتلك طاقة حركية ≥ Ea', 'تغيير نوع المواد المتفاعلة', 'إلغاء الحاجة للتوجيه الفراغي الصحيح', 'خفض السرعة الجزيئية المتوسطة'],
    correctIndex: 0,
    explanation: 'رفع الحرارة يزيح منحنى توزيع الطاقات لقيم أعلى، فيضاعف نسبة الجزيئات القادرة على تجاوز حاجز التنشيط.',
  },
  {
    id: 11,
    question: 'في قانون سرعة التفاعل Rate = k[A]²[B]، ماذا يحدث للسرعة عند مضاعفة [A] مع ثبات [B] والحرارة؟',
    options: ['تتضاعف مرتين', 'تزداد أربع مرات', 'تبقى ثابتة', 'تقل إلى الربع'],
    correctIndex: 1,
    explanation: 'رتبة التفاعل بالنسبة للمادة A هي 2، لذا مضاعفة [A] ترفع السرعة بمقدار 2² = 4 أضعاف.',
  },
  {
    id: 12,
    question: 'أيّ عامل يغيّر قيمة ثابت سرعة التفاعل (k) لتفاعل محدد؟',
    options: ['تغيير درجة الحرارة أو إضافة عامل حفاز', 'زيادة حجم وعاء التفاعل فقط', 'تغيير تركيز المتفاعلات عند حرارة ثابتة', 'زيادة زمن المراقبة'],
    correctIndex: 0,
    explanation: 'وفق معادلة أرينيوس، يعتمد k على درجة الحرارة وطاقة التنشيط، ولا يتأثر بالتراكيز عند ثبات الحرارة.',
  },
  {
    id: 13,
    question: 'ما وظيفة الإنزيمات داخل جسم الإنسان من منظور الحركية الكيميائية؟',
    options: ['رفع حرارة الجسم لتسريع التفاعلات', 'إيقاف التفاعلات في الخلايا', 'العمل كعوامل حفازة حيوية تخفض Ea وتسرّع التفاعلات عند 37°C', 'زيادة طاقة التنشيط'],
    correctIndex: 2,
    explanation: 'الإنزيمات عوامل حفازة حيوية تُمكّن التفاعلات الخلوية من الحدوث بسرعة فائقة عند حرارة الجسم الطبيعية.',
  },
  {
    id: 14,
    question: 'في علاقة السرعة الجزيئية Vrms = √(3RT / M)، كيف تتأثر السرعة عند رفع درجة الحرارة المطلقة (T)؟',
    options: ['تقل السرعة الجزيئية', 'تبقى ثابتة', 'تنعدم الحركة', 'تزداد طردياً مع الجذر التربيعي لدرجة الحرارة المطلقة (√T)'],
    correctIndex: 3,
    explanation: 'تتناسب Vrms طردياً مع √T، لذا فإن رفع الحرارة يزيد سرعة الجزيئات وطاقة تصادماتها.',
  },
  {
    id: 15,
    question: 'لماذا يتفاعل مسحوق مادة صلبة أسرع من قطعة كبيرة من المادة نفسها في الظروف نفسها؟',
    options: ['لأن طاقة التنشيط تنعدم في المسحوق', 'لأن زيادة مساحة السطح المعرّض ترفع عدد التصادمات الفعالة في الثانية', 'لأن كتلة المادة تزداد عند طحنها', 'لأن الحرارة ترتفع تلقائياً'],
    correctIndex: 1,
    explanation: 'تجزئة المادة الصلبة تزيد مساحة السطح المكشوفة للجزيئات المتفاعلة، مما يضاعف معدل التصادمات الفعالة.',
  },
];

const QUIZ_ROUND_SIZE = 5;

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildQuizRound(bank: QuizQuestion[], size: number, seenCounts: number[]): QuizSlot[] {
  const pickedIndices = shuffleArray(bank.map((_, i) => i))
    .sort((a, b) => (seenCounts[a] ?? 0) - (seenCounts[b] ?? 0))
    .slice(0, Math.min(bank.length, size));

  return pickedIndices.map((bankIndex) => ({
    bankIndex,
    optionOrder: shuffleArray(bank[bankIndex].options.map((_, i) => i)),
  }));
}

// ====================================================
// MAIN CHEMICAL KINETICS SIMULATION PAGE
// ====================================================
const ChemicalKineticsSimulation: React.FC = () => {
  const [temperature, setTemperature] = useState<number>(350);
  const [concentration, setConcentration] = useState<number>(60);
  const [hasCatalyst, setHasCatalyst] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [use2DMode, setUse2DMode] = useState<boolean>(false);
  const [productCount, setProductCount] = useState<number>(0);
  const [resetNonce, setResetNonce] = useState<number>(0);

  // Shuffled 15-question quiz state
  const seenQuestionsRef = useRef<number[]>([]);
  const [quizRoundNumber, setQuizRoundNumber] = useState(1);
  const [quizSlots, setQuizSlots] = useState<QuizSlot[]>(() =>
    buildQuizRound(KINETICS_QUIZ_BANK, QUIZ_ROUND_SIZE, [])
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const eaWithout = 75; // kJ/mol
  const eaWith = 45; // kJ/mol
  const activeEa = hasCatalyst ? eaWith : eaWithout;

  const R = 8.314e-3; // kJ/(mol·K)
  const rateConstantK = useMemo(
    () => Math.exp(-activeEa / (R * temperature)) * 1e7,
    [activeEa, temperature, R]
  );

  const totalMolecules = Math.min(80, Math.floor(concentration * 0.75) + 15);
  const yieldPercentage = Math.min(100, Math.round((productCount / Math.max(1, totalMolecules)) * 100));
  const rmsSpeed = Math.round(Math.sqrt((3 * 8.314 * temperature) / 0.028));

  // Live ref for challenge engine
  const liveRef = useRef({ hasCatalyst, yieldPercentage, temperature, rateConstantK, concentration });
  useEffect(() => {
    liveRef.current = { hasCatalyst, yieldPercentage, temperature, rateConstantK, concentration };
  }, [hasCatalyst, yieldPercentage, temperature, rateConstantK, concentration]);

  const challenges: ChallengeDef[] = useMemo(
    () => [
      {
        id: 'catalyst-activation',
        title: 'كسر حاجز طاقة التنشيط بالمحفّز',
        description: 'فعّل العامل الحفاز البلاتيني وسخّن المفاعل لتجاوز نسبة تحوّل 75% من المتفاعلات إلى نواتج.',
        targetDescription: 'نسبة النواتج ≥ 75% مع تفعيل العامل الحفاز',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        points: 200,
        checkSuccess: () => liveRef.current.hasCatalyst && liveRef.current.yieldPercentage >= 75,
      },
      {
        id: 'speed-doubling',
        title: 'مضاعفة سرعة التفاعل الحرارية',
        description: 'ارفع درجة الحرارة إلى 450 K على الأقل لزيادة التصادمات الفعالة ورفع ثابت السرعة k فوق 20 s⁻¹.',
        targetDescription: 'الحرارة ≥ 450 K وثابت السرعة k ≥ 20 s⁻¹',
        durationSeconds: 60,
        requiredHoldSeconds: 2,
        points: 150,
        checkSuccess: () => liveRef.current.temperature >= 450 && liveRef.current.rateConstantK >= 20,
      },
      {
        id: 'high-concentration-yield',
        title: 'تكثيف التصادمات برفع التركيز',
        description: 'ارفع تركيز المتفاعلات إلى 80% على الأقل لزيادة احتمالية التقاء الجزيئات في وحدة الحجم.',
        targetDescription: 'تركيز المتفاعلات ≥ 80%',
        durationSeconds: 45,
        requiredHoldSeconds: 2,
        points: 120,
        checkSuccess: () => liveRef.current.concentration >= 80,
      },
    ],
    []
  );

  const handleReset = () => {
    setTemperature(350);
    setConcentration(60);
    setHasCatalyst(false);
    setIsPlaying(true);
    setProductCount(0);
    setResetNonce((n) => n + 1);
  };

  const activeQuizQuestions = useMemo(
    () =>
      quizSlots.map(({ bankIndex, optionOrder }) => {
        const q = KINETICS_QUIZ_BANK[bankIndex];
        return {
          ...q,
          options: optionOrder.map((o) => q.options[o]),
          correctIndex: optionOrder.indexOf(q.correctIndex),
        };
      }),
    [quizSlots]
  );

  const answeredCount = activeQuizQuestions.filter((q) => quizAnswers[q.id] !== undefined).length;
  const quizScore = activeQuizQuestions.reduce(
    (acc, q) => (quizAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const handleNewQuizRound = () => {
    quizSlots.forEach((slot) => {
      seenQuestionsRef.current[slot.bankIndex] = (seenQuestionsRef.current[slot.bankIndex] ?? 0) + 1;
    });
    setQuizSlots(buildQuizRound(KINETICS_QUIZ_BANK, QUIZ_ROUND_SIZE, seenQuestionsRef.current));
    setQuizRoundNumber((prev) => prev + 1);
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const fallback2D = (
    <KineticsCanvas2D
      temperature={temperature}
      concentration={concentration}
      hasCatalyst={hasCatalyst}
      isPlaying={isPlaying}
      resetNonce={resetNonce}
      onReactionCount={setProductCount}
    />
  );

  return (
    <PageShell>
      <PageHeader
        title="مختبر الحركية الكيميائية ونظرية التصادم"
        description="استكشف أثر درجة الحرارة والتركيز والعامل الحفاز على طاقة التنشيط ومعدل التصادمات الفعالة وفق معادلة أرينيوس."
        icon={Flame}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'التجارب والمختبرات', to: '/experiments' },
          { label: 'الحركية الكيميائية ونظرية التصادم' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUse2DMode((prev) => !prev)}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent"
              aria-label={use2DMode ? 'التبديل إلى العرض ثلاثي الأبعاد' : 'التبديل إلى الوضع الخفيف ثنائي الأبعاد'}
              aria-pressed={use2DMode}
            >
              <Layers className="w-4 h-4 text-primary" />
              <span>{use2DMode ? 'العرض ثلاثي الأبعاد' : 'الوضع الخفيف (2D)'}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="min-h-[40px] rounded-xl gap-1.5 border-border bg-card text-foreground hover:bg-accent"
              aria-label="إعادة ضبط المفاعل والقيم الافتراضية"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة ضبط المفاعل</span>
            </Button>
          </div>
        }
      />

      {/* Live Kinetic Telemetry Strip (Pure Design Tokens, Every Number with Unit) */}
      <section aria-label="القياسات الحركية اللحظية" className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
          <div className="text-[11px] text-muted-foreground">ثابت سرعة التفاعل (k)</div>
          <div className="mt-1 text-base font-bold text-primary" dir="ltr">
            {rateConstantK.toFixed(2)} s⁻¹
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">وفق معادلة أرينيوس</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
          <div className="text-[11px] text-muted-foreground">طاقة التنشيط (Ea)</div>
          <div className={`mt-1 text-base font-bold ${hasCatalyst ? 'text-success' : 'text-foreground'}`} dir="ltr">
            {activeEa} kJ/mol
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            {hasCatalyst ? 'مسار محفّز بالبلاتين' : 'مسار دون عامل حفاز'}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
          <div className="text-[11px] text-muted-foreground">نسبة تحوّل النواتج</div>
          <div className="mt-1 text-base font-bold text-foreground">{yieldPercentage}%</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            {productCount} ناتج من {totalMolecules} جزيء
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm min-w-0">
          <div className="text-[11px] text-muted-foreground">السرعة الجزيئية المتوسطة</div>
          <div className="mt-1 text-base font-bold text-foreground" dir="ltr">
            {rmsSpeed} m/s
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            عند {temperature} K ({temperature - 273} °C)
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 3D/2D Reaction Chamber & Sliders Column */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            {/* Top Bar: Catalyst Switch + Playback Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-3 rounded-2xl border border-border bg-background px-3.5 py-2.5 cursor-pointer">
                <Switch
                  checked={hasCatalyst}
                  onCheckedChange={(val) => {
                    setHasCatalyst(val);
                    try {
                      labSound.play(val ? 'laser' : 'click');
                    } catch {
                      // ignore audio error
                    }
                  }}
                  aria-label="تفعيل أو تعطيل العامل الحفاز البلاتيني"
                />
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Sparkles className={`w-4 h-4 shrink-0 ${hasCatalyst ? 'text-success' : 'text-muted-foreground'}`} />
                  <span>
                    العامل الحفاز البلاتيني: {hasCatalyst ? 'مفعّل (45 kJ/mol)' : 'معطّل (75 kJ/mol)'}
                  </span>
                </span>
              </label>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setIsPlaying((prev) => !prev)}
                  className="min-h-[40px] rounded-xl gap-1.5 px-3.5 text-xs"
                  aria-label={isPlaying ? 'إيقاف حركة الجزيئات' : 'تشغيل حركة الجزيئات'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setProductCount(0);
                    setResetNonce((n) => n + 1);
                  }}
                  className="min-h-[40px] rounded-xl gap-1.5 px-3 text-xs border-border bg-background text-foreground hover:bg-accent"
                  aria-label="إعادة بدء التفاعل بالمعاملات الحالية"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>تفاعل جديد</span>
                </Button>
              </div>
            </div>

            {/* Reaction Chamber Viewport (data-preserve-dark keeps chamber crisp in light mode) */}
            <div
              data-preserve-dark="true"
              className="relative w-full h-[300px] sm:h-[440px] rounded-2xl overflow-hidden border border-border bg-[#070b18]"
            >
              {use2DMode ? (
                fallback2D
              ) : (
                <SimQualityGate fallback={fallback2D}>
                  <KineticsCanvas3D
                    temperature={temperature}
                    concentration={concentration}
                    hasCatalyst={hasCatalyst}
                    isPlaying={isPlaying}
                    resetNonce={resetNonce}
                    onReactionCount={setProductCount}
                  />
                </SimQualityGate>
              )}

              {/* Compact Legend Overlay */}
              <div
                data-preserve-dark="true"
                className="absolute top-3 right-3 px-3 py-2 bg-slate-950/85 border border-slate-700/80 rounded-xl text-xs shadow-md pointer-events-none"
                style={{ color: '#f8fafc' }}
              >
                <div className="flex items-center gap-1.5 font-bold mb-1" style={{ color: '#6ee7b7' }}>
                  <Activity className="w-3.5 h-3.5" />
                  <span>حجرة التصادمات الفعالة</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px]" style={{ color: '#cbd5e1' }}>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block" />
                    متفاعلات: {Math.max(0, totalMolecules - productCount)} جزيء
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                    نواتج: {productCount} جزيء
                  </span>
                </div>
              </div>
            </div>

            {/* Sliders Control Panel (Readable text-xs labels, zero text-[10px]) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5">
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-foreground">
                    <Flame className="w-4 h-4 text-primary shrink-0" />
                    <span>درجة الحرارة المطلقة</span>
                  </span>
                  <Badge variant="outline" className="border-border bg-card text-primary font-mono">
                    {temperature} K ({temperature - 273} °C)
                  </Badge>
                </div>
                <Slider
                  value={[temperature]}
                  onValueChange={(val) => setTemperature(val[0])}
                  min={200}
                  max={650}
                  step={10}
                  aria-label="درجة الحرارة بالكلفن"
                />
                <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                  <span>تبريد بطيء (200 K)</span>
                  <span>تسخين مرتفع (650 K)</span>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5">
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-foreground">
                    <Gauge className="w-4 h-4 text-primary shrink-0" />
                    <span>تركيز المواد المتفاعلة</span>
                  </span>
                  <Badge variant="outline" className="border-border bg-card text-primary font-mono">
                    {concentration}% ({totalMolecules} جزيء)
                  </Badge>
                </div>
                <Slider
                  value={[concentration]}
                  onValueChange={(val) => setConcentration(val[0])}
                  min={20}
                  max={100}
                  step={5}
                  aria-label="تركيز المواد المتفاعلة بالنسبة المئوية"
                />
                <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                  <span>محلول مخفف (20%)</span>
                  <span>كثافة تصادمات عالية (100%)</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Working Lab Challenge Engine */}
          <LabChallengeEngine challenges={challenges} />

          {/* Scientific Formulas & Facts (Pure Design Tokens) */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary shrink-0" />
              <h2 className="text-sm font-bold text-foreground">القوانين الأساسية وحقائق الحركية الكيميائية</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">معادلة أرينيوس</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  k = A · e^(−Ea / RT)
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  تربط ثابت السرعة k بطاقة التنشيط Ea ودرجة الحرارة المطلقة T.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">قانون سرعة التفاعل</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  Rate = k [A]ᵐ [B]ⁿ
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  يعبّر عن سرعة التفاعل بدلالة تراكيز المواد المتفاعلة ورتبها.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1">
                <div className="text-xs font-bold text-foreground">السرعة الجزيئية المتوسطة</div>
                <div className="font-mono text-xs text-primary font-bold" dir="ltr">
                  Vrms = √(3RT / M)
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  تزداد سرعة حركة الجزيئات طردياً مع الجذر التربيعي لدرجة الحرارة.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-background p-3.5 space-y-1.5">
              <h3 className="text-xs font-bold text-foreground">حقائق علمية وتطبيقية</h3>
              <ul className="text-xs text-muted-foreground space-y-1.5 list-disc list-inside leading-relaxed">
                <li>تعمل الإنزيمات كعوامل حفازة حيوية تخفض طاقة التنشيط وتسرّع التفاعلات ملايين المرات عند 37°C.</li>
                <li>تستخدم السيارات الحديثة محوّلاً حفازاً من البلاتين لتحويل الغازات السامة إلى غازات أقل ضرراً في أجزاء من الثانية.</li>
                <li>يتشكّل المركب النشط المؤقت في قمة حاجز طاقة التنشيط ويدوم لأجزاء ضئيلة جداً من الثانية.</li>
              </ul>
            </div>
          </Card>
        </div>

        {/* Sidebar: AI CoPilot & Native Design-Token Quiz */}
        <div className="space-y-5 min-w-0">
          <LiveAILabCoPilot
            simName="الحركية الكيميائية ونظرية التصادم"
            subject="chemistry"
            liveHint={
              hasCatalyst
                ? 'العامل الحفاز يخفض حاجز طاقة التنشيط Ea من 75 إلى 45 kJ/mol؛ تلاحظ تسارع تحوّل المتفاعلات إلى نواتج عند السطح المعدني.'
                : temperature > 500
                ? 'الحرارة المرتفعة تزيد متوسط الطاقة الحركية للجزيئات، فترتفع نسبة الجزيئات القادرة على تجاوز حاجز Ea.'
                : 'تعتمد سرعة التفاعل على تردد التصادمات الفعالة التي تمتلك طاقة كافية وتوجيهاً مناسباً.'
            }
            currentParameters={{
              'درجة الحرارة': `${temperature} K (${temperature - 273} °C)`,
              'تركيز المتفاعلات': `${concentration}%`,
              'العامل الحفاز': hasCatalyst ? 'مفعّل (بلاتين)' : 'معطّل',
              'طاقة التنشيط Ea': `${activeEa} kJ/mol`,
              'ثابت السرعة k': `${rateConstantK.toFixed(2)} s⁻¹`,
              'نسبة النواتج': `${yieldPercentage}%`,
            }}
          />

          {/* Shuffled 15-Question Quiz Card (Pure Design Tokens) */}
          <Card className="rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-foreground">اختبار الفهم</h2>
                  <p className="text-xs text-muted-foreground">
                    الجولة {quizRoundNumber} • {activeQuizQuestions.length} أسئلة من أصل {KINETICS_QUIZ_BANK.length} سؤالاً
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={handleNewQuizRound}
                className="min-h-[38px] text-xs gap-1.5 rounded-xl shrink-0"
                aria-label="توليد جولة جديدة بأسئلة مختلفة"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>أسئلة جديدة</span>
              </Button>
            </div>

            <div className="space-y-3">
              {activeQuizQuestions.map((q, index) => (
                <div
                  key={`${quizRoundNumber}-${q.id}`}
                  className="rounded-2xl border border-border bg-background p-3.5 space-y-2.5"
                >
                  <h3 className="text-xs font-bold text-foreground leading-relaxed">
                    {index + 1}. {q.question}
                  </h3>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = quizAnswers[q.id] === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
                      let btnStyle =
                        'bg-card border-border text-foreground hover:bg-accent hover:text-accent-foreground';
                      if (quizSubmitted) {
                        if (isCorrect) {
                          btnStyle = 'bg-success/10 border-success text-foreground font-semibold';
                        } else if (isSelected) {
                          btnStyle = 'bg-destructive/10 border-destructive text-foreground';
                        } else {
                          btnStyle = 'bg-card border-border text-muted-foreground opacity-80';
                        }
                      } else if (isSelected) {
                        btnStyle = 'bg-primary text-primary-foreground border-primary font-semibold';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={`w-full min-h-[44px] text-right px-3 py-2.5 text-xs rounded-xl border transition-colors leading-relaxed ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="p-2.5 rounded-xl bg-card border border-border text-xs text-muted-foreground leading-relaxed">
                      <span className="font-bold text-primary">التفسير العلمي: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {!quizSubmitted ? (
              <Button
                onClick={() => setQuizSubmitted(true)}
                disabled={answeredCount < activeQuizQuestions.length}
                className="w-full min-h-[44px] text-xs font-bold rounded-xl"
              >
                {answeredCount < activeQuizQuestions.length
                  ? `أجب عن جميع الأسئلة أولاً (${answeredCount}/${activeQuizQuestions.length})`
                  : 'تسليم الإجابات وتقييم الفهم'}
              </Button>
            ) : (
              <div className="rounded-2xl border border-primary/40 bg-background p-4 text-center space-y-3">
                <div className="text-sm font-bold text-foreground">
                  النتيجة: {quizScore} من {activeQuizQuestions.length}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {quizScore === activeQuizQuestions.length
                    ? 'أداء ممتاز! أتقنت مبادئ الحركية الكيميائية ونظرية التصادم.'
                    : 'راجع التفسيرات العلمية أعلاه ثم جرّب جولة جديدة بأسئلة مختلفة.'}
                </p>
                <Button onClick={handleNewQuizRound} className="w-full min-h-[42px] text-xs font-bold rounded-xl gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>إعادة المحاولة بأسئلة جديدة</span>
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageShell>
  );
};

export default ChemicalKineticsSimulation;
