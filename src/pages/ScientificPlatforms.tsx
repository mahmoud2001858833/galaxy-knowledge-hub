import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Atom, FlaskConical, Microscope, Sigma, Sparkles } from 'lucide-react';
import { LAB_SUBJECTS, LAB_TOOLS } from '@/features/science-lab/registry';
import { LabToolCard } from '@/features/science-lab/LabToolCard';
import { PlatformsCatalog } from '@/components/subjects/PlatformsCatalog';

const FEATURED = ['projectile', 'circuit', 'balancer', 'electron-config', 'punnett', 'dna-protein', 'equation-solver', 'unit-circle'];

/** «المنصات العلمية»: الفيزياء والكيمياء والأحياء والرياضيات، كل منصة بأدواتها. */
const ScientificPlatforms: React.FC = () => (
  <PlatformsCatalog
    title="المنصات العلمية"
    tagline="أربع منصات علمية، لكل منها أدواتها: حسابات مع شرح، ومساعد ذكي، وعلماء، وبنك أسئلة، ومختبر تفاعلي من 16 أداة."
    icon={Atom}
    accent={['--brand-to', '--brand-from']}
    seo={{
      title: 'المنصات العلمية: الفيزياء والكيمياء والأحياء والرياضيات | آفاق العلم',
      description: 'المنصات العلمية في آفاق العلم: منصة الفيزياء، منصة الكيمياء بالجدول الدوري التفاعلي، منصة الأحياء وموسوعة الأمراض، ومنصة الرياضيات برسم الدوال، مع مساعد ذكي للمنهاج الأردني.',
      keywords: 'المنصات العلمية, منصة الفيزياء, منصة الكيمياء, منصة الأحياء, منصة الرياضيات, المنهاج الأردني, آفاق العلم',
      path: '/scientific-platforms',
    }}
    platforms={[
      { id: 'physics', kind: 'physics', title: 'منصة الفيزياء', tagline: 'الميكانيكا والكهرباء والبصريات والفيزياء الحديثة', accent: ['--brand-to', '--chart-4'], icon: Atom, to: '/physics', requiresAuth: true, tools: ['الحسابات الفيزيائية', 'المساعد الذكي', 'علماء الفيزياء', 'بنك الأسئلة', 'تجارب 3D'] },
      { id: 'chemistry', kind: 'chemistry', title: 'منصة الكيمياء', tagline: 'الجدول الدوري التفاعلي والحسابات والتفاعلات', accent: ['--chart-4', '--brand-to'], icon: FlaskConical, to: '/chemistry', requiresAuth: true, tools: ['الجدول الدوري', 'الحسابات الكيميائية', 'المساعد الذكي', 'علماء الكيمياء', 'بنك الأسئلة'] },
      { id: 'biology', kind: 'biology', title: 'منصة الأحياء', tagline: 'الخلية والوراثة وجسم الإنسان والأمراض', accent: ['--brand-from', '--brand-to'], icon: Microscope, to: '/biology', requiresAuth: true, tools: ['الحسابات الحيوية', 'المساعد الذكي', 'علماء الأحياء', 'موسوعة الأمراض', 'بنك الأسئلة'] },
      { id: 'math', kind: 'math', title: 'منصة الرياضيات', tagline: 'الحاسبة ورسم الدوال وحل المسائل خطوة بخطوة', accent: ['--chart-5', '--gold'], icon: Sigma, to: '/mathematics', requiresAuth: true, tools: ['الحاسبة', 'رسم الدوال', 'المساعد الذكي', 'أعلام الرياضيات', 'بنك الأسئلة'] },
    ]}
  >
    <section aria-labelledby="sci-lab" className="mt-12 overflow-hidden rounded-[2.5rem] border border-border bg-card p-6 shadow-sm sm:p-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground"><Sparkles className="h-3.5 w-3.5" aria-hidden />جديد · مفتوح للجميع دون تسجيل</span>
          <h2 id="sci-lab" className="mt-3 text-3xl font-black text-card-foreground sm:text-4xl">المختبر التفاعلي</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">{LAB_TOOLS.length} أداة تحرّك فيها المتغيرات وترى النتيجة فوراً، مع القانون والخطوات: من المقذوفات والدارات إلى موازنة المعادلات ومربع بانيت والمصفوفات.</p>
        </div>
        <Link to="/science-tools" className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-black text-primary-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          كل الأدوات<ArrowLeft className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURED.map((id) => LAB_TOOLS.find((t) => t.id === id)).filter(Boolean).map((t) => <LabToolCard key={t!.id} tool={t!} accent={LAB_SUBJECTS[t!.subject].accent} to={`/science-tools/${t!.id}`} />)}
      </div>
    </section>
  </PlatformsCatalog>
);

export default ScientificPlatforms;
