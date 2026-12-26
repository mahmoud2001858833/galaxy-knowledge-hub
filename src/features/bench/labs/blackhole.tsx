import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { defineLab, type Values } from '../kit/types';
import type { Sim } from '../kit/sim';
import { Tag } from '../kit/props';
import { glow, metal } from '../kit/materials';
import { ask, B, cam, flip, N, rd, rng, say, task } from '../kit/short';

const RS = 1; // the hole's radius in the scene
interface S { far: number; near: number; ph: number }
const slow = (v: Values) => Math.sqrt(1 - 1.5 / N(v, 'r')); // clock on a circular orbit
const M = (v: Values) => 10 ** N(v, 'mass');
/** Light paths near a black hole: each pixel's ray is bent step by step (u'' = 3/2 u² in units of the radius). */
const FRAG = `precision highp float; varying vec3 vP; uniform vec3 eye; uniform float t; uniform float disk; uniform float lens; uniform float steps;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 sky(vec3 d){vec3 c=vec3(.004,.006,.012);vec3 q=d*70.;vec3 i=floor(q);float r=h(i);vec3 o=vec3(h(i+3.),h(i+7.),h(i+11.))*.6+.2;float s=smoothstep(.16,.0,length(fract(q)-o))*step(.965,r);c+=s*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h(i+5.))*1.6;q=d*170.;i=floor(q);s=smoothstep(.3,.0,length(fract(q)-.5))*step(.975,h(i));c+=s*.45;float b=exp(-pow(dot(d,normalize(vec3(.3,.86,.42)))*3.2,2.));float g=n(d*5.)*.6+n(d*13.)*.4;c+=b*(.035+.13*g*g)*vec3(.95,.8,.72)*smoothstep(.2,.7,n(d*3.4+4.)+.15);return c;}
void main(){vec3 p=eye,v=normalize(vP-eye);float l2=dot(cross(p,v),cross(p,v));vec3 c=vec3(0.);float a=1.;bool in_=false;
float b=dot(p,v);float disc=b*b-(dot(p,p)-196.);if(dot(p,p)>196.){if(disc<0.){gl_FragColor=vec4(sky(v),1.);return;}p+=v*(-b-sqrt(disc));}
for(int i=0;i<260;i++){if(float(i)>steps)break;float r=length(p);if(r<1.){in_=true;break;}if(r>14.6)break;float dt=clamp(r*.055,.03,.42);if(abs(p.y)<.25&&r<9.)dt=min(dt,max(.03,abs(p.y)*.7+.03));vec3 q=p+v*dt;
if(disk>.5&&p.y*q.y<0.){vec3 e=mix(p,q,p.y/(p.y-q.y));float R=length(e);if(R>3.&&R<8.5){float w=pow(.5/(R*R*R),.5);float an=atan(e.z,e.x)+t*w*5.;vec3 s=vec3(cos(an)*R,sin(an)*R,0.);float k=n(vec3(s.xy*2.6,t*.12))*.5+n(vec3(s.xy*6.,3.))*.3+n(vec3(R*9.,1.,2.))*.35;float edge=smoothstep(3.,3.35,R)*smoothstep(8.5,5.2,R);float beta=sqrt(.5/(R-1.));vec3 vel=normalize(vec3(-e.z,0.,e.x))*-beta;float dop=sqrt(1.-beta*beta)/(1.+dot(vel,normalize(v)))*sqrt(1.-1./R);float T=pow(3.1/R,.75)*dop;vec3 col=mix(vec3(1.,.22,.04),vec3(1.,.72,.36),smoothstep(.45,.85,T));col=mix(col,vec3(.86,.93,1.),smoothstep(.95,1.45,T));float I=pow(T,3.6)*(.35+1.5*k)*edge*2.1;c+=a*col*I;a*=1.-clamp(edge*(.35+.55*k),0.,.92);}}
v+=-1.5*lens*l2*p/pow(r,5.)*dt;p=q;if(lens>.5)v=normalize(v)*1.;}
if(!in_)c+=a*sky(normalize(v));c=c/(1.+c*.42);gl_FragColor=vec4(pow(c,vec3(.82)),1.);}`;

function Scene({ sim }: { sim: Sim<S> }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({ uniforms: { eye: { value: new THREE.Vector3() }, t: { value: 0 }, disk: { value: 1 }, lens: { value: 1 }, steps: { value: 230 } }, vertexShader: 'varying vec3 vP; void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, toneMapped: false }), []), sky = useRef<THREE.Mesh>(null), ship = useRef<THREE.Group>(null), gl = useThree((s) => s.gl), avg = useRef(16);
  useFrame(({ camera }, dt) => { mat.uniforms.eye.value.copy(camera.position); mat.uniforms.t.value = sim.s.far; mat.uniforms.disk.value = B(sim.v, 'disk') ? 1 : 0; mat.uniforms.lens.value = B(sim.v, 'lens') ? 1 : 0; avg.current += (dt * 1000 - avg.current) * 0.03; if (avg.current > 26) mat.uniforms.steps.value = Math.max(110, mat.uniforms.steps.value - 1); sky.current?.position.copy(camera.position); const r = N(sim.v, 'r') * RS; if (ship.current) { ship.current.position.set(Math.cos(sim.s.ph) * r, 0.12, Math.sin(sim.s.ph) * r); ship.current.rotation.y = -sim.s.ph; } void gl; });
  return (
    <group>
      <mesh ref={sky} material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[60, 48, 32]} /></mesh>
      <group ref={ship} scale={0.75}><mesh material={metal('#e6eaec', 0.25)} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.09, 0.26, 8, 20]} /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.3, 0, 0]} material={metal('#2f66a8', 0.4)}><boxGeometry args={[0.34, 0.015, 0.2]} /></mesh>)}<mesh position={[0, 0.12, 0]} material={glow('#5fe0a0', 3)}><sphereGeometry args={[0.035, 12, 8]} /></mesh><pointLight intensity={2} distance={2} position={[0, 0.6, 0.4]} /><Tag at={[0, 0.42, 0]} tone="green">مسبارك</Tag></group>
    </group>
  );
}
export default defineLab<S>({
  id: 'black-hole-relativity', subject: 'physics', stage: 'space', reach: 8, wide: true, timed: true, speeds: [0.5, 1, 4],
  title: 'الثقب الأسود', aim: 'أرسل مسباراً حول ثقب أسود، وشاهد الضوء ينحني والزمن يتباطأ.',
  params: [rng('r', 'بُعد المسبار (بأنصاف أقطار الثقب)', 3, 12, 0.05, 6, 'Rs', { digits: 2, hint: 'أقرب مدار مستقر عند 3.' }), rng('mass', 'كتلة الثقب: 10 مرفوعة إلى', 0.7, 10, 0.05, 6.6, 'شمس', { digits: 2, hint: '6.6 هو ثقب مركز درب التبانة، و9.8 هو M87*.' }), flip('disk', 'قرص الغاز المتوهج', true), flip('lens', 'انحناء الضوء', true, { hint: 'أطفئه لترى كيف كان سيبدو لو سار الضوء مستقيماً.' })],
  readings: [rd('Rs', 'نصف قطر الثقب'), rd('slow', 'سرعة زمن المسبار', '%', 1), rd('hour', 'ساعة عنده تساوي هنا', 'min', 1), rd('v', 'سرعته', '% من الضوء', 1), rd('P', 'زمن الدورة'), rd('tide', 'فرق الشد على 2 متر', 'g')],
  init: () => ({ far: 0, near: 0, ph: 0.9 }),
  step: (s, v, dt) => { s.far += dt; s.near += dt * slow(v); s.ph += (dt * 5) / Math.SQRT2 / N(v, 'r') ** 1.5; },
  read: (s, v) => { const Rs = 2.953 * M(v), r = N(v, 'r') * Rs * 1000, GM = 1.327e20 * M(v), P = 2 * Math.PI * Math.sqrt(r ** 3 / GM), tide = (2 * GM * 2) / r ** 3 / 9.81, km = Rs < 1000 ? `${Rs.toFixed(0)} km` : Rs < 1e8 ? `${(Rs / 1e6).toFixed(2)} مليون km` : `${(Rs / 1.496e8).toFixed(1)} AU`; return { Rs: km, slow: 100 * slow(v), hour: 60 / slow(v), v: 100 / Math.sqrt(2 * (N(v, 'r') - 1)), P: P < 1 ? `${(P * 1000).toFixed(1)} ms` : P < 120 ? `${P.toFixed(1)} s` : P < 7200 ? `${(P / 60).toFixed(1)} min` : P < 172800 ? `${(P / 3600).toFixed(1)} h` : `${(P / 86400).toFixed(1)} يوم`, tide: tide < 0.01 ? tide.toExponential(1) : tide > 1e5 ? tide.toExponential(1) : tide, far: s.far, near: s.near, r: N(v, 'r') }; },
  trace: [{ id: 'far', label: 'ساعة بعيدة', unit: 's', tone: 'primary' }, { id: 'near', label: 'ساعة المسبار', unit: 's', tone: 'gold' }],
  Scene,
  views: [cam('من بعيد', [0, 2.0, 15], [0, 0, 0]), cam('من فوق', [0, 12, 7], [0, 0, 0]), cam('على حافة القرص', [0, 0.55, 12], [0, 0, 0])],
  record: ['r', 'mass', 'slow', 'v', 'P'],
  graphs: [{ title: 'تباطؤ الزمن مع القرب', x: 'r', y: 'slow', xLabel: 'البعد (Rs)', yLabel: 'سرعة الزمن (%)', xRange: [3, 12], theory: (x) => 100 * Math.sqrt(1 - 1.5 / x) }],
  missions: [
    task('edge', 'أقرب مدار', 'أوصل المسبار إلى آخر مدار مستقر عند 3 Rs.', 'يدور بنصف سرعة الضوء ويسير زمنه بنسبة 71% فقط من زمننا. أقرب من ذلك يهوي حتماً.', ({ v }) => N(v, 'r') <= 3.001),
    task('lens', 'ما خلف الثقب', 'أطفئ انحناء الضوء ثم أعد تشغيله وقارن شكل القرص، واختم به مطفأً.', 'القوس الذي تراه فوق الثقب هو الجزء الخلفي من القرص، انحنى ضوؤه فوقه نحوك.', ({ v, s }) => s.far > 2 && !B(v, 'lens') && B(v, 'disk')),
    task('tide', 'رحلة آمنة', 'اختر كتلة يكون عندها فرق الشد على جسمك أقل من 0.01 g عند البعد 3 إلى 4 Rs.', 'غريب لكنه صحيح: الثقب العملاق ألطف عند حافته من الصغير، فهذا يمزّقك قبل أن تصل.', ({ v }) => { const r = N(v, 'r') * 2953 * M(v); return N(v, 'r') <= 4 && (4 * 1.327e20 * M(v)) / r ** 3 / 9.81 < 0.01; }),
  ],
  learn: [
    say('أفق الحدث', 'السطح الذي لا يخرج منه ضوء. ليس سطحاً صلباً، بل حد في المكان.', 'Rs = 2GM/c² ≈ 3 km لكل كتلة شمسية'),
    say('الجاذبية تبطئ الزمن', 'كلما اقتربت من كتلة كبيرة سار زمنك أبطأ. وأقمار تحديد المواقع تصحح هذا الأثر كل يوم حتى قرب الأرض.', 'τ = t √(1 − 3Rs/2r) في مدار دائري'),
    say('لماذا جانب أسطع؟', 'الغاز يدور قرابة نصف سرعة الضوء. الجانب القادم نحوك يبدو أسطع وأكثر زرقة، والمبتعد أخفت وأكثر حمرة.'),
    say('رأيناه فعلاً', 'أول صورة لثقب أسود نُشرت في نيسان 2019 للثقب M87*، وثقب مركز مجرتنا في أيار 2022.'),
  ],
  quiz: [
    ask('لو صارت الشمس ثقباً أسود بالكتلة نفسها، ماذا يحدث لمدار الأرض؟', 'لا يتغيّر', ['تُبتلع الأرض', 'تطير بعيداً', 'يتوقف'], 'الجاذبية على بُعدنا تعتمد على الكتلة، وهي لم تتغيّر.'),
    ask('كم نصف قطر ثقب كتلته 10 شموس؟', '30 km', ['3 km', '300 km', '7000 km'], '3 km لكل كتلة شمسية.'),
    ask('أين يسير الزمن أبطأ؟', 'قرب الثقب', ['بعيداً عنه', 'متساوٍ', 'في الفراغ البعيد'], 'تباطؤ الزمن الجاذبي.'),
    ask('ما الحلقة الساطعة الرقيقة حول الظل؟', 'ضوء دار حول الثقب قبل أن يصل إلينا', ['سطح الثقب', 'نجم خلفه', 'انفجار'], 'حلقة الفوتونات.'),
    ask('من أين يأتي وهج الثقب وهو لا يصدر ضوءاً؟', 'من الغاز الساخن حوله', ['من داخله', 'من النجوم البعيدة فقط', 'من انشطار نووي'], 'الاحتكاك يسخّنه إلى ملايين الدرجات.'),
  ],
  note: 'مسارات الضوء محسوبة خطوة خطوة بمعادلة ثقب غير دوّار. ألوان القرص مقرّبة، وحركته مسرّعة.',
});
