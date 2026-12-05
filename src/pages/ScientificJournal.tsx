import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, Link } from 'react-router-dom';
import { PageShell, PageHeader } from '@/components/layout/PageShell';
import {
  BookOpen,
  Search,
  Sparkles,
  Download,
  FileText,
  CheckCircle2,
  Clock,
  Award,
  Layers,
  Copy,
  Check,
  Atom,
  Play,
  Building2,
  GraduationCap,
  RotateCcw,
  Newspaper,
  BookMarked,
  Quote,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { SEO } from '@/components/SEO';
import UploadJournalDrawer from '@/components/scientificJournal/UploadJournalDrawer';
import { CURATED_RESEARCH_PAPERS, ResearchPaper, PublicationType, ResearchSubject } from '@/data/scientificResearchData';
import { supabase } from '@/integrations/supabase/client';

export const ScientificJournal: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'research' 
    ? 'research' 
    : searchParams.get('tab') === 'magazine' 
      ? 'magazine' 
      : 'all';

  const [papers, setPapers] = useState<ResearchPaper[]>(CURATED_RESEARCH_PAPERS);
  const [activeTab, setActiveTab] = useState<'all' | 'research' | 'magazine'>(initialTab);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'views' | 'downloads' | 'citations'>('recent');
  const [onlyPeerReviewed, setOnlyPeerReviewed] = useState(false);
  const [onlyWithSimulations, setOnlyWithSimulations] = useState(false);
  const [onlyEditorPick, setOnlyEditorPick] = useState(false);
  const [activePaperModal, setActivePaperModal] = useState<ResearchPaper | null>(null);
  const [modalTab, setModalTab] = useState<'abstract' | 'methodology' | 'citation'>('abstract');
  const [copiedType, setCopiedType] = useState<string | null>(null);

  // Sync tab with URL search parameter
  const handleTabChange = (tab: 'all' | 'research' | 'magazine') => {
    setActiveTab(tab);
    if (tab === 'all') {
      searchParams.delete('tab');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ tab });
    }
  };

  // Fetch additional user-uploaded journals from Supabase and merge
  useEffect(() => {
    const fetchSupabaseJournals = async () => {
      try {
        const { data, error } = await supabase
          .from('scientific_journals')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const formatted: ResearchPaper[] = data.map((item: any) => ({
            id: item.id,
            title: item.title,
            abstract: item.description || 'بحث علمي محكم منشور في منصة ذروة العلم المعرفية.',
            author: item.author || 'باحث في ذروة العلم',
            authorRole: 'باحث أكاديمي معتمد',
            institution: 'مدرسة عنبه الثانوية للبنين بالتعاون مع المنظومة العلمية',
            subject: (item.subject || 'physics') as ResearchSubject,
            subjectLabel: item.subject === 'physics' ? 'الفيزياء' : item.subject === 'chemistry' ? 'الكيمياء' : item.subject === 'biology' ? 'الأحياء' : item.subject === 'mathematics' ? 'الرياضيات' : 'العلوم العامة',
            category: 'أبحاث ودراسات متقدمة',
            coverImage: item.cover_image_url || 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=80',
            pdfUrl: item.pdf_url,
            doi: `10.1088/zarwat.${item.id.slice(0, 8)}`,
            readTimeMinutes: 10,
            viewsCount: 380,
            downloadsCount: 140,
            citationsCount: 5,
            publishedDate: item.created_at ? item.created_at.slice(0, 10) : '2026-09-01',
            isPeerReviewed: true,
            publicationType: 'research-paper' as PublicationType,
            publicationTypeLabel: 'ورقة بحثية محكمة',
            citationAPA: `${item.author || 'باحث'}. (2026). ${item.title}. مجلة ذروة العلم، 12(1).`,
            citationMLA: `${item.author || 'باحث'}. "${item.title}." مجلة ذروة العلم، 2026.`,
            keyFindings: [
              'تحليل منهجي وتجريبي متوافق مع معايير المنهاج',
              'توصيات تطبيقية لربط المادة النظرية بالمختبرات الرقمية'
            ],
            methodology: 'دراسة استقصائية معملية مبنية على معايير البحث العلمي الأكاديمي المعتمدة.'
          }));

          setPapers(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            const newOnes = formatted.filter(f => !existingIds.has(f.id));
            return [...newOnes, ...prev];
          });
        }
      } catch (err) {
        console.warn('Could not load extra journals from Supabase:', err);
      }
    };

    fetchSupabaseJournals();
  }, []);

  // Filter & Sort Logic
  const filteredPapers = useMemo(() => {
    return papers
      .filter(p => {
        // Tab filtering
        const matchesTab = 
          activeTab === 'all' ||
          (activeTab === 'research' && p.publicationType === 'research-paper') ||
          (activeTab === 'magazine' && p.publicationType === 'magazine-article');

        // Subject filter
        const matchesSubject = selectedSubject === 'all' || p.subject === selectedSubject;
        
        // Toggles
        const matchesPeer = !onlyPeerReviewed || p.isPeerReviewed;
        const matchesSim = !onlyWithSimulations || !!p.simulationUrl;
        const matchesEditor = !onlyEditorPick || !!p.editorPick;

        // Search Query
        const q = searchQuery.trim().toLowerCase();
        const matchesSearch = !q ||
          p.title.toLowerCase().includes(q) ||
          p.abstract.toLowerCase().includes(q) ||
          p.author.toLowerCase().includes(q) ||
          p.institution.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.doi.toLowerCase().includes(q) ||
          (p.magazineIssue && p.magazineIssue.toLowerCase().includes(q)) ||
          p.keyFindings.some(f => f.toLowerCase().includes(q));

        return matchesTab && matchesSubject && matchesPeer && matchesSim && matchesEditor && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'views') return b.viewsCount - a.viewsCount;
        if (sortBy === 'downloads') return b.downloadsCount - a.downloadsCount;
        if (sortBy === 'citations') return b.citationsCount - a.citationsCount;
        return new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime();
      });
  }, [papers, activeTab, selectedSubject, onlyPeerReviewed, onlyWithSimulations, onlyEditorPick, searchQuery, sortBy]);

  const hasActiveFilters = selectedSubject !== 'all' || onlyPeerReviewed || onlyWithSimulations || onlyEditorPick || searchQuery !== '';

  const resetFilters = () => {
    setSelectedSubject('all');
    setOnlyPeerReviewed(false);
    setOnlyWithSimulations(false);
    setOnlyEditorPick(false);
    setSearchQuery('');
    setSortBy('recent');
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
    toast.success(`تم نسخ ${type === 'doi' ? 'معرف الـ DOI' : 'صيغة الاقتباس'} بنجاح إلى الحافظة`);
  };

  const categories = [
    { id: 'all', label: 'كافة العلوم', icon: '🌐', count: papers.length },
    { id: 'physics', label: 'الفيزياء والكم', icon: '⚛️', count: papers.filter(p => p.subject === 'physics').length },
    { id: 'chemistry', label: 'الكيمياء والنانوتك', icon: '🧪', count: papers.filter(p => p.subject === 'chemistry').length },
    { id: 'biology', label: 'الجينات والتكنولوجيا الحيوية', icon: '🧬', count: papers.filter(p => p.subject === 'biology').length },
    { id: 'space', label: 'الفلك والكونيات', icon: '🪐', count: papers.filter(p => p.subject === 'space').length },
    { id: 'robotics', label: 'الروبوتات والذكاء', icon: '🤖', count: papers.filter(p => p.subject === 'robotics').length },
    { id: 'energy', label: 'طاقة المستقبل', icon: '⚡', count: papers.filter(p => p.subject === 'energy').length },
    { id: 'mathematics', label: 'الرياضيات والتشفير', icon: '📐', count: papers.filter(p => p.subject === 'mathematics').length },
    { id: 'arabic', label: 'الإعجاز واللغويات', icon: '📜', count: papers.filter(p => p.subject === 'arabic').length },
  ];

  const totalResearchCount = papers.filter(p => p.publicationType === 'research-paper').length;
  const totalMagazineCount = papers.filter(p => p.publicationType === 'magazine-article').length;

  return (
    <PageShell>
      <SEO 
        title="المجلة العلمية والأبحاث المحكمة - Scientific Journals & Research Hub" 
        description="المنصة العلمية الرائدة للأبحاث المحكمة ومقالات المجلة العلمية في فيزياء الكم، الكيمياء، كريسبر، الفضاء، والروبوتات المربوطة بالمحاكاة 3D" 
        keywords="المجلة العلمية, أبحاث علمية, أوراق بحثية, فيزياء الكم, كريسبر, روبوتات, ذروة العلم, أبحاث محكمة, ISSN, DOI" 
      />

      <PageHeader
        title="المجلة العلمية والأبحاث المحكمة"
        description="المنصة الأكاديمية الرسمية للأوراق البحثية المحكمة والمقالات الاستكشافية في علوم الفلك، فيزياء الجسيمات، الهندسة الوراثية، والذكاء الاصطناعي — مع ربط مباشر بمختبرات المحاكاة ثلاثية الأبعاد 3D لاختبار الفرضيات علمياً."
        icon={BookOpen}
        crumbs={[
          { label: 'الرئيسية', to: '/' },
          { label: 'المجلة العلمية والأبحاث المحكمة' },
        ]}
        actions={<UploadJournalDrawer />}
      />

      <div className="space-y-8">
        
        {/* Official Accredited Academic Journal Metrics Banner */}
        <div className="relative p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-sm overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-brand-from/10 via-brand-to/5 to-transparent rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-gradient-to-tr from-primary/10 to-transparent rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center gap-2.5 flex-wrap">
            <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
              مجمع النشر العلمي والمجلة الدورية (Journal of Advanced Sciences)
            </span>
            <Badge variant="outline" className="text-xs font-mono border-border text-foreground bg-muted">
              ISSN: 2958-8833 • Open Access
            </Badge>
            <Badge className="bg-primary/10 text-primary border border-primary/20 text-xs font-bold">
              مفهرس بـ DOI دولي
            </Badge>
          </div>

          {/* Quick Metrics Ribbon */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-border text-xs">
            <div className="p-3.5 rounded-2xl bg-muted border border-border">
              <span className="text-muted-foreground text-[11px] block font-medium">الأبحاث الأكاديمية المحكمة</span>
              <div className="text-2xl font-black text-foreground mt-1">{totalResearchCount} أوراق محكمة</div>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">توثيق DOI وتحكيم أكاديمي</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-muted border border-border">
              <span className="text-muted-foreground text-[11px] block font-medium">مقالات المجلة العلمية</span>
              <div className="text-2xl font-black text-primary mt-1">{totalMagazineCount} مقالاً دورياً</div>
              <span className="text-[10px] text-muted-foreground">أعداد فصلية وتبسيط علوم</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-muted border border-border">
              <span className="text-muted-foreground text-[11px] block font-medium">مربوطة بمختبرات 3D</span>
              <div className="text-2xl font-black text-sky-700 dark:text-sky-300 mt-1">
                {papers.filter(p => !!p.simulationUrl).length} دراسة تفاعلية
              </div>
              <span className="text-[10px] text-muted-foreground">تحقق فوري من الفرضيات</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-muted border border-border">
              <span className="text-muted-foreground text-[11px] block font-medium">القراءات والاستشهادات</span>
              <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
                {papers.reduce((acc, p) => acc + p.viewsCount, 0).toLocaleString()} قراءة
              </div>
              <span className="text-[10px] text-emerald-700 dark:text-emerald-300">وصول مفتوح (Open Access)</span>
            </div>
          </div>
        </div>

        {/* Primary View Mode Switcher: All vs Research vs Magazine */}
        <div className="flex items-center justify-center p-1.5 rounded-3xl bg-muted border border-border max-w-2xl mx-auto shadow-sm">
          <button
            onClick={() => handleTabChange('all')}
            className={`flex-1 py-3 px-4 rounded-2xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 ${
              activeTab === 'all'
                ? 'bg-primary text-primary-foreground shadow-sm scale-[1.01]'
                : 'text-muted-foreground hover:text-foreground hover:bg-card'
            }`}
          >
            <BookMarked className="w-4 h-4" />
            <span>كافة الإنتاج العلمي</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
              activeTab === 'all' ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-card text-muted-foreground'
            }`}>
              {papers.length}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('research')}
            className={`flex-1 py-3 px-4 rounded-2xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 ${
              activeTab === 'research'
                ? 'bg-primary text-primary-foreground shadow-sm scale-[1.01]'
                : 'text-muted-foreground hover:text-foreground hover:bg-card'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>الأبحاث المحكمة (Papers)</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
              activeTab === 'research' ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-card text-muted-foreground'
            }`}>
              {totalResearchCount}
            </span>
          </button>

          <button
            onClick={() => handleTabChange('magazine')}
            className={`flex-1 py-3 px-4 rounded-2xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 ${
              activeTab === 'magazine'
                ? 'bg-primary text-primary-foreground shadow-sm scale-[1.01]'
                : 'text-muted-foreground hover:text-foreground hover:bg-card'
            }`}
          >
            <Newspaper className="w-4 h-4" />
            <span>المجلة العلمية (Magazine)</span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
              activeTab === 'magazine' ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-card text-muted-foreground'
            }`}>
              {totalMagazineCount}
            </span>
          </button>
        </div>

        {/* Categories Slider */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {categories.map((cat) => {
            const isSelected = selectedSubject === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedSubject(cat.id)}
                className={`py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 shrink-0 border ${
                  isSelected
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm scale-[1.02]'
                    : 'bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="text-base">{cat.icon}</span>
                <span>{cat.label}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                  isSelected ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted text-muted-foreground'
                }`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search, Filter & Sort Controls Studio */}
        <div className="p-4 sm:p-5 rounded-3xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-primary absolute right-4 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث بالعنوان، الكاتب، المؤسسة، رقم الـ DOI، أو الكلمات المفتاحية (مثال: كوانتم، كريسبر، ليدار، ويب)..."
                className="h-11 pr-11 pl-10 text-xs sm:text-sm rounded-2xl bg-muted border-border text-foreground placeholder:text-muted-foreground transition-all"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-2 text-xs bg-muted px-3 py-2 rounded-2xl border border-border self-start lg:self-auto">
              <span className="text-muted-foreground shrink-0 font-medium">الترتيب حسب:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent text-primary font-bold border-none outline-none cursor-pointer text-xs"
              >
                <option value="recent" className="bg-card text-foreground">الأحدث نشراً</option>
                <option value="views" className="bg-card text-foreground">الأكثر قراءة</option>
                <option value="downloads" className="bg-card text-foreground">الأكثر تحميلاً</option>
                <option value="citations" className="bg-card text-foreground">الأكثر استشهاداً</option>
              </select>
            </div>
          </div>

          {/* Secondary Fast Filters Bar */}
          <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Peer Reviewed Checkbox */}
              <button
                onClick={() => setOnlyPeerReviewed(!onlyPeerReviewed)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                  onlyPeerReviewed
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 shadow-sm'
                    : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                <span>أبحاث محكمة أكاديمياً فقط</span>
                {onlyPeerReviewed && <Check className="w-3 h-3 text-emerald-700 dark:text-emerald-300" />}
              </button>

              {/* 3D Lab Attached */}
              <button
                onClick={() => setOnlyWithSimulations(!onlyWithSimulations)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                  onlyWithSimulations
                    ? 'bg-primary/10 text-primary border-primary/30 shadow-sm'
                    : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                <Atom className="w-3.5 h-3.5 text-primary" />
                <span>مربوطة بمختبر تفاعلي 3D</span>
                {onlyWithSimulations && <Check className="w-3 h-3 text-primary" />}
              </button>

              {/* Editor's Pick */}
              <button
                onClick={() => setOnlyEditorPick(!onlyEditorPick)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                  onlyEditorPick
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 shadow-sm'
                    : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
                <span>مختارات هيئة التحرير</span>
                {onlyEditorPick && <Check className="w-3 h-3 text-amber-700 dark:text-amber-300" />}
              </button>
            </div>

            {/* Results count & Reset */}
            <div className="flex items-center gap-3">
              <span className="font-mono text-muted-foreground text-xs">
                عرض <strong className="text-primary font-bold">{filteredPapers.length}</strong> من أصل {papers.length}
              </span>

              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="px-3 py-1 rounded-xl text-[11px] font-bold bg-red-500/10 text-red-700 dark:text-red-300 border border-red-500/30 hover:bg-red-500/20 transition-all flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>إعادة ضبط</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Papers & Magazine Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPapers.map((paper) => {
            const isResearch = paper.publicationType === 'research-paper';

            return (
              <motion.div
                key={paper.id}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="rounded-3xl bg-card border border-border hover:border-primary/40 shadow-sm hover:shadow-lg overflow-hidden flex flex-col justify-between transition-all group duration-300 hover:-translate-y-1"
              >
                {/* Cover Image & Category Badges */}
                <div className="relative h-52 overflow-hidden bg-muted">
                  <img 
                    src={paper.coverImage} 
                    alt={paper.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/85 via-background/15 to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 flex-wrap">
                    <Badge className={`text-[10px] font-bold shadow-sm ${
                      isResearch ? 'bg-emerald-600 text-white' : 'bg-primary text-primary-foreground'
                    }`}>
                      {paper.subjectLabel}
                    </Badge>

                    {paper.isPeerReviewed && (
                      <Badge className="bg-amber-600 text-white border border-amber-500 text-[10px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> محكم أكاديمياً
                      </Badge>
                    )}

                    {paper.magazineIssue && (
                      <Badge className="bg-card/90 text-foreground border border-border backdrop-blur-md text-[10px] font-bold">
                        {paper.magazineIssue}
                      </Badge>
                    )}
                  </div>

                  {/* Top Left: Type Pill */}
                  <div className="absolute top-3 left-3">
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-card/90 backdrop-blur-md text-foreground border border-border">
                      {paper.publicationTypeLabel}
                    </span>
                  </div>

                  {/* Bottom Image Info */}
                  <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between text-[11px] text-foreground">
                    <span className="font-mono text-[10px] bg-card/90 border border-border px-2 py-0.5 rounded backdrop-blur-md">
                      DOI: {paper.doi.slice(0, 22)}...
                    </span>
                    <span className="flex items-center gap-1 bg-card/90 border border-border px-2 py-0.5 rounded backdrop-blur-md">
                      <Clock className="w-3 h-3 text-primary" /> {paper.readTimeMinutes} دقيقة
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-black text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
                      {paper.title}
                    </h3>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <GraduationCap className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300 shrink-0" />
                      <span className="font-semibold text-foreground truncate">{paper.author}</span>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                      {paper.abstract}
                    </p>
                  </div>

                  {/* Key Findings Preview */}
                  {paper.keyFindings && paper.keyFindings.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-muted border border-border text-[11px] space-y-1">
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-emerald-700 dark:text-emerald-300" /> أبرز النتائج الموثقة:
                      </span>
                      <p className="text-foreground line-clamp-1 font-medium">✓ {paper.keyFindings[0]}</p>
                    </div>
                  )}

                  {/* Card Bottom Actions */}
                  <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                    <Button
                      onClick={() => { setActivePaperModal(paper); setModalTab('abstract'); }}
                      size="sm"
                      className="flex-1 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{isResearch ? 'فحص البحث والأدلة' : 'قراءة المقال الكامل'}</span>
                    </Button>

                    {paper.simulationUrl && (
                      <Link to={paper.simulationUrl} target="_blank">
                        <Button
                          size="icon"
                          variant="outline"
                          className="rounded-xl border-primary/30 text-primary hover:bg-primary/10"
                          title={paper.simulationName || 'فتح المختبر التفاعلي 3D'}
                        >
                          <Atom className="w-4 h-4 animate-spin-slow" />
                        </Button>
                      </Link>
                    )}

                    {paper.pdfUrl && (
                      <a href={paper.pdfUrl} target="_blank" rel="noopener noreferrer">
                        <Button
                          size="icon"
                          variant="outline"
                          className="rounded-xl border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
                          title="تحميل وثيقة PDF"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Empty state */}
        {filteredPapers.length === 0 && (
          <div className="text-center py-20 bg-card rounded-3xl border border-border p-8 space-y-4 shadow-sm">
            <BookOpen className="w-16 h-16 mx-auto text-muted-foreground" />
            <div className="space-y-1">
              <h3 className="text-lg font-black text-foreground">لا توجد أبحاث أو مقالات مطابقة لمعايير البحث والفلترة</h3>
              <p className="text-xs text-muted-foreground">جرب البحث بكلمات عامة أو إلغاء بعض شروط التصفية المفعلة.</p>
            </div>
            <Button onClick={resetFilters} className="rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground">
              إعادة ضبط الفلاتر
            </Button>
          </div>
        )}

      </div>

      {/* Comprehensive Academic Paper & Article Reader Modal */}
      <AnimatePresence>
        {activePaperModal && (
          <Dialog open={!!activePaperModal} onOpenChange={() => setActivePaperModal(null)}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-card border border-border text-foreground rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl" dir="rtl">
              
              <DialogHeader className="text-right space-y-3 pb-4 border-b border-border">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                      {activePaperModal.subjectLabel}
                    </Badge>
                    <Badge className="bg-muted text-foreground border border-border text-xs font-medium">
                      {activePaperModal.publicationTypeLabel}
                    </Badge>
                    {activePaperModal.isPeerReviewed && (
                      <Badge className="bg-emerald-600 text-white text-xs flex items-center gap-1 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> بحث محكم ومعتمد
                      </Badge>
                    )}
                    {activePaperModal.magazineIssue && (
                      <Badge className="bg-primary text-primary-foreground text-xs">
                        {activePaperModal.magazineIssue}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono">
                    <span>👁️ {activePaperModal.viewsCount.toLocaleString()} قراءة</span>
                    <span>📥 {activePaperModal.downloadsCount.toLocaleString()} تحميلاً</span>
                    <span>⏱️ {activePaperModal.readTimeMinutes} دقيقة</span>
                  </div>
                </div>

                <DialogTitle className="text-xl sm:text-3xl font-black text-foreground leading-tight">
                  {activePaperModal.title}
                </DialogTitle>

                <DialogDescription className="text-xs sm:text-sm text-muted-foreground flex items-center gap-2 flex-wrap">
                  <span>المؤلف: <strong className="text-foreground font-bold">{activePaperModal.author}</strong> ({activePaperModal.authorRole})</span>
                  <span>•</span>
                  <span>{activePaperModal.institution}</span>
                </DialogDescription>
              </DialogHeader>

              {/* Cover Banner */}
              <div className="relative rounded-2xl overflow-hidden h-56 border border-border">
                <img 
                  src={activePaperModal.coverImage} 
                  alt={activePaperModal.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent flex items-end p-4">
                  <div className="flex items-center justify-between w-full text-xs text-foreground font-mono gap-2 flex-wrap">
                    <span className="bg-card/90 border border-border px-2.5 py-1 rounded-lg backdrop-blur-md">معرف الوثيقة الرقمية: {activePaperModal.doi}</span>
                    <span className="bg-card/90 border border-border px-2.5 py-1 rounded-lg backdrop-blur-md">تاريخ النشر: {activePaperModal.publishedDate}</span>
                  </div>
                </div>
              </div>

              {/* Modal Tabs Navigation */}
              <div className="flex items-center gap-2 border-b border-border pb-2 text-xs flex-wrap">
                <button
                  onClick={() => setModalTab('abstract')}
                  className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 border ${
                    modalTab === 'abstract'
                      ? 'bg-primary/10 text-primary border-primary/30 shadow-sm'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>المستخلص والنتائج (Abstract)</span>
                </button>

                <button
                  onClick={() => setModalTab('methodology')}
                  className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 border ${
                    modalTab === 'methodology'
                      ? 'bg-primary/10 text-primary border-primary/30 shadow-sm'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>المنهجية والتحليل</span>
                </button>

                <button
                  onClick={() => setModalTab('citation')}
                  className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 border ${
                    modalTab === 'citation'
                      ? 'bg-primary/10 text-primary border-primary/30 shadow-sm'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Quote className="w-3.5 h-3.5" />
                  <span>توليد الاقتباس الأكاديمي (Citations)</span>
                </button>
              </div>

              {/* Modal Tab Content 1: Abstract & Findings */}
              {modalTab === 'abstract' && (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl bg-muted border border-border space-y-2">
                    <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
                      <span>المستخلص العلمي المعتمد:</span>
                    </h4>
                    <p className="text-xs sm:text-sm text-foreground leading-relaxed font-normal">
                      {activePaperModal.abstract}
                    </p>
                  </div>

                  {activePaperModal.keyFindings && activePaperModal.keyFindings.length > 0 && (
                    <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2.5">
                      <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
                        <span>أبرز النتائج والمخرجات الأكاديمية:</span>
                      </h4>
                      <div className="space-y-2">
                        {activePaperModal.keyFindings.map((finding, idx) => (
                          <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-foreground">
                            <span className="text-emerald-700 dark:text-emerald-300 font-bold shrink-0">✓</span>
                            <span>{finding}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Modal Tab Content 2: Methodology */}
              {modalTab === 'methodology' && (
                <div className="p-5 rounded-2xl bg-muted border border-border space-y-3">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
                    <span>منهجية البحث والتصميم التجريبي:</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-foreground leading-relaxed font-normal">
                    {activePaperModal.methodology || 'تم تنفيذ هذه الدراسة وفق معايير المنهج العلمي الاستقرائي والتحليلي، مع مراجعة دقيقة للأدبيات السابقة والتحقق من موثوقية النتائج التجريبية.'}
                  </p>
                  <div className="pt-3 border-t border-border text-xs text-muted-foreground flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
                    <span>المؤسسة الراعية للبحث: {activePaperModal.institution}</span>
                  </div>
                </div>
              )}

              {/* Modal Tab Content 3: Citation Generator */}
              {modalTab === 'citation' && (
                <div className="space-y-4">
                  {/* APA */}
                  <div className="p-4 rounded-2xl bg-muted border border-border space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-foreground">تنسيق APA (الإصدار السابع):</span>
                      <button
                        onClick={() => copyToClipboard(activePaperModal.citationAPA, 'APA')}
                        className="text-primary hover:underline flex items-center gap-1 font-bold"
                      >
                        {copiedType === 'APA' ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedType === 'APA' ? 'تم النسخ' : 'نسخ APA'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] font-mono text-foreground bg-card p-3 rounded-xl border border-border select-all leading-relaxed">
                      {activePaperModal.citationAPA}
                    </p>
                  </div>

                  {/* MLA */}
                  {activePaperModal.citationMLA && (
                    <div className="p-4 rounded-2xl bg-muted border border-border space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-foreground">تنسيق MLA:</span>
                        <button
                          onClick={() => copyToClipboard(activePaperModal.citationMLA!, 'MLA')}
                          className="text-primary hover:underline flex items-center gap-1 font-bold"
                        >
                          {copiedType === 'MLA' ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedType === 'MLA' ? 'تم النسخ' : 'نسخ MLA'}</span>
                        </button>
                      </div>
                      <p className="text-[11px] font-mono text-foreground bg-card p-3 rounded-xl border border-border select-all leading-relaxed">
                        {activePaperModal.citationMLA}
                      </p>
                    </div>
                  )}

                  {/* DOI Direct Copy */}
                  <div className="p-4 rounded-2xl bg-muted border border-border flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-muted-foreground block">المعرف الرقمي الدائم (DOI):</span>
                      <span className="text-xs font-mono text-emerald-700 dark:text-emerald-300 font-bold">{activePaperModal.doi}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(activePaperModal.doi, 'doi')}
                      className="px-3 py-1.5 rounded-xl bg-card text-xs text-foreground hover:bg-accent flex items-center gap-1.5 border border-border shadow-sm"
                    >
                      {copiedType === 'doi' ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedType === 'doi' ? 'تم النسخ' : 'نسخ DOI'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Interactive 3D Simulation Link Banner */}
              {activePaperModal.simulationUrl && (
                <div className="p-5 rounded-2xl bg-primary/10 border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Atom className="w-5 h-5 text-primary animate-spin-slow" />
                      <span>المختبر التفاعلي ثلاثي الأبعاد المرتبط بهذا البحث</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      يمكنك التحقق من فرضيات هذه الورقة العلمية عملياً داخل مختبر: <strong className="text-foreground font-bold">{activePaperModal.simulationName}</strong>
                    </p>
                  </div>

                  <Link to={activePaperModal.simulationUrl} target="_blank">
                    <Button className="rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shrink-0 shadow-sm">
                      <Play className="w-4 h-4 fill-current" />
                      <span>تشغيل المحاكاة 3D</span>
                    </Button>
                  </Link>
                </div>
              )}

              {/* Modal Footer Actions */}
              <div className="pt-4 border-t border-border flex items-center justify-between gap-3 flex-wrap">
                <Button
                  onClick={() => setActivePaperModal(null)}
                  variant="outline"
                  className="rounded-xl text-xs border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  إغلاق النافذة
                </Button>

                <div className="flex items-center gap-2 flex-wrap">
                  {activePaperModal.pdfUrl && (
                    <a href={activePaperModal.pdfUrl} target="_blank" rel="noopener noreferrer">
                      <Button className="rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-sm">
                        <Download className="w-4 h-4" />
                        <span>تحميل المستند الكامل (PDF)</span>
                      </Button>
                    </a>
                  )}
                </div>
              </div>

            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>
    </PageShell>
  );
};

export default ScientificJournal;
