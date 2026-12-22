import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Compass,
  Eye,
  ExternalLink,
  Globe2,
  Palette,
  RotateCcw,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LabChoice } from '@/features/science-lab/LabKit';
import { supabase } from '@/integrations/supabase/client';
import {
  ARTIST_ERA_FILTERS,
  ARTIST_MOVEMENT_FILTERS,
  ARTIST_REGION_FILTERS,
  ArtistData,
  ArtistEra,
  ArtistMovementGroup,
  ArtistRegion,
  FAMOUS_ARTISTS,
} from '@/data/artistsData';
import { formatCompactCount } from './ArtTextFormat';

interface RemoteArtistRow {
  id: string;
  name: string;
  birth_year?: string | null;
  death_year?: string | null;
  nationality?: string | null;
  art_style?: string | null;
  image_url?: string | null;
  biography?: string | null;
  famous_works?: string[] | null;
}

function getArtistInitials(artist: ArtistData): string {
  if (artist.monogram) return artist.monogram;
  const words = artist.nameAr.trim().split(/\s+/);
  if (words.length >= 2) return `${words[0][0]} ${words[words.length - 1][0]}`;
  return words[0]?.slice(0, 2) || 'ف';
}

const ArtistPortrait: React.FC<{
  artist: ArtistData;
  failed: boolean;
  onError: () => void;
  className?: string;
}> = ({ artist, failed, onError, className = '' }) => {
  const tokenName = artist.accentToken ?? '--primary';

  if (!artist.image_url || failed) {
    return (
      <div
        role="img"
        aria-label={`شعار الحرفين للفنان ${artist.nameAr}`}
        className={`flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center ${className}`}
        style={{
          background: `linear-gradient(145deg, hsl(var(${tokenName}) / 0.18), hsl(var(--card)))`,
        }}
      >
        <div
          className="flex h-20 w-20 items-center justify-center rounded-3xl border text-2xl font-black shadow-sm"
          style={{
            borderColor: `hsl(var(${tokenName}) / 0.35)`,
            backgroundColor: `hsl(var(${tokenName}) / 0.14)`,
            color: `hsl(var(${tokenName}))`,
          }}
        >
          {getArtistInitials(artist)}
        </div>
        <span className="text-[11px] font-bold text-muted-foreground">{artist.nationalityAr}</span>
      </div>
    );
  }

  return (
    <img
      src={artist.image_url}
      alt={`بورتريه ${artist.nameAr} (${artist.name})`}
      loading="lazy"
      onError={onError}
      className={`h-full w-full object-cover object-top ${className}`}
    />
  );
};

const ArtistsGallery: React.FC = () => {
  const [artists, setArtists] = useState<ArtistData[]>(FAMOUS_ARTISTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [eraFilter, setEraFilter] = useState<ArtistEra | 'all'>('all');
  const [movementFilter, setMovementFilter] = useState<ArtistMovementGroup | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<ArtistRegion | 'all'>('all');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    const fetchArtists = async () => {
      try {
        const { data, error } = await supabase.from('artists').select('*').order('name');

        if (!active || error || !data || data.length === 0) return;

        const rows = data as RemoteArtistRow[];
        const merged: ArtistData[] = FAMOUS_ARTISTS.map((local) => {
          const remote = rows.find(
            (r) =>
              r.name.toLowerCase().includes(local.name.toLowerCase()) ||
              local.name.toLowerCase().includes(r.name.toLowerCase()),
          );
          if (remote && remote.famous_works && remote.famous_works.length > 0) {
            return { ...local, famous_works: remote.famous_works };
          }
          return local;
        });

        setArtists(merged);
      } catch {
        // Keep curated dataset on offline/error
      }
    };

    void fetchArtists();
    return () => {
      active = false;
    };
  }, []);

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const filteredArtists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return artists.filter((artist) => {
      if (eraFilter !== 'all' && artist.era !== eraFilter) return false;
      if (movementFilter !== 'all' && artist.movementGroup !== movementFilter) return false;
      if (regionFilter !== 'all' && artist.region !== regionFilter) return false;
      if (!q) return true;
      return (
        artist.nameAr.toLowerCase().includes(q) ||
        artist.name.toLowerCase().includes(q) ||
        artist.nationalityAr.toLowerCase().includes(q) ||
        artist.art_styleAr.toLowerCase().includes(q) ||
        artist.art_style.toLowerCase().includes(q) ||
        artist.famous_works.some((w) => w.toLowerCase().includes(q))
      );
    });
  }, [artists, eraFilter, movementFilter, regionFilter, searchQuery]);

  const selectedArtist = useMemo(
    () => artists.find((a) => a.id === selectedArtistId) ?? null,
    [artists, selectedArtistId],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    eraFilter !== 'all' ||
    movementFilter !== 'all' ||
    regionFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setEraFilter('all');
    setMovementFilter('all');
    setRegionFilter('all');
  };

  // Dedicated Artist Page View
  if (selectedArtist) {
    const currentIndex = filteredArtists.findIndex((a) => a.id === selectedArtist.id);
    const prevArtist = currentIndex > 0 ? filteredArtists[currentIndex - 1] : null;
    const nextArtist =
      currentIndex >= 0 && currentIndex < filteredArtists.length - 1
        ? filteredArtists[currentIndex + 1]
        : null;

    return (
      <div className="space-y-5" dir="rtl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedArtistId(null)}
            className="gap-1.5 rounded-xl text-xs font-bold"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>العودة إلى دليل الفنانين</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!prevArtist}
              onClick={() => prevArtist && setSelectedArtistId(prevArtist.id)}
              className="gap-1 rounded-xl text-xs"
            >
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>السابق</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!nextArtist}
              onClick={() => nextArtist && setSelectedArtistId(nextArtist.id)}
              className="gap-1 rounded-xl text-xs"
            >
              <span>التالي</span>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <Card className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
          <CardContent className="space-y-6 p-5 sm:p-6">
            {/* Hero facts + portrait */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
              <div className="mx-auto aspect-[4/5] w-48 overflow-hidden rounded-2xl border border-border bg-muted shadow-sm md:w-full">
                <ArtistPortrait
                  artist={selectedArtist}
                  failed={failedImages.has(selectedArtist.id)}
                  onError={() => markImageFailed(selectedArtist.id)}
                />
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="border-primary/30 bg-primary/15 text-primary hover:bg-primary/20">
                      {selectedArtist.art_styleAr}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {selectedArtist.regionAr}
                    </Badge>
                  </div>
                  <h2 className="text-2xl font-black text-foreground sm:text-3xl">
                    {selectedArtist.nameAr}
                  </h2>
                  <p className="text-sm font-medium text-muted-foreground" dir="ltr">
                    {selectedArtist.name}
                  </p>
                </div>

                {/* Fact grid */}
                <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-2xl border border-border bg-background p-3">
                    <dt className="text-[11px] font-bold text-muted-foreground">سنوات الحياة</dt>
                    <dd className="mt-1 font-mono text-xs font-black text-foreground" dir="ltr">
                      {selectedArtist.birth_year} – {selectedArtist.death_year}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-border bg-background p-3">
                    <dt className="text-[11px] font-bold text-muted-foreground">الجنسية</dt>
                    <dd className="mt-1 text-xs font-black text-foreground">
                      {selectedArtist.nationalityAr}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-border bg-background p-3">
                    <dt className="text-[11px] font-bold text-muted-foreground">العصر</dt>
                    <dd className="mt-1 text-xs font-black text-foreground">
                      {selectedArtist.eraAr}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-border bg-background p-3">
                    <dt className="text-[11px] font-bold text-muted-foreground">الحركة الفنية</dt>
                    <dd className="mt-1 text-xs font-black text-foreground">
                      {selectedArtist.movementGroupAr}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-2xl border border-border bg-secondary/30 p-4">
                  <h3 className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-primary">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>السيرة والأثر الفني</span>
                  </h3>
                  <p className="text-sm leading-relaxed text-foreground/90">
                    {selectedArtist.biography}
                  </p>
                  {selectedArtist.image_source && (
                    <a
                      href={selectedArtist.image_source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      <span>
                        مصدر الصورة ({selectedArtist.image_license || 'Public Domain'})
                      </span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* How to look at their works (3 observation prompts) */}
            <section className="rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-foreground">
                <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>كيف تنظر إلى أعماله</span>
              </h3>
              <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {selectedArtist.how_to_look.map((prompt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-2xl border border-border bg-card p-3.5 text-xs leading-relaxed text-foreground"
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-xs font-black text-primary"
                      dir="ltr"
                    >
                      {idx + 1}
                    </span>
                    <span>{prompt}</span>
                  </li>
                ))}
              </ol>
            </section>

            {/* Try their style with links to platform BTEC tools */}
            <section className="rounded-2xl border border-border bg-secondary/25 p-4 sm:p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-black text-foreground">
                <Wrench className="h-4 w-4 text-gold" aria-hidden="true" />
                <span>جرّب أسلوبه في أدوات المنصة</span>
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {selectedArtist.try_tools.map((tool) => (
                  <Link
                    key={tool.to}
                    to={tool.to}
                    className="group flex flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-4 transition hover:border-primary/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-foreground group-hover:text-primary">
                        {tool.label}
                      </span>
                      <ArrowLeft
                        className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:-translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">{tool.hint}</p>
                  </Link>
                ))}
              </div>
            </section>

            {/* Works & Key techniques */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-black text-foreground">
                  <Palette className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>أبرز الأعمال المعروفة</span>
                </h3>
                <ul className="space-y-2">
                  {selectedArtist.famous_works.map((work, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                    >
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-[10px] font-bold text-primary"
                        dir="ltr"
                      >
                        {idx + 1}
                      </span>
                      <span>{work}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-black text-foreground">
                  <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>أبرز التقنيات والبصمات الفنية</span>
                </h3>
                <ul className="space-y-2">
                  {selectedArtist.key_techniques.map((tech, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
                      <span>{tech}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Gallery & Filters View
  return (
    <div className="space-y-5" dir="rtl">
      <Card className="rounded-3xl border border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-black text-foreground">
              <Globe2 className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>ابحث وصفّ الفنانين</span>
            </CardTitle>
            <span className="text-xs font-bold text-muted-foreground" aria-live="polite">
              {formatCompactCount(
                filteredArtists.length,
                'فنان',
                'فنانان',
                'فنانين',
                'فنانا',
              )}
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="relative">
            <label htmlFor="artists-search" className="sr-only">
              ابحث باسم الفنان أو المدرسة أو العمل
            </label>
            <Search
              className="pointer-events-none absolute inset-y-0 right-3.5 my-auto h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="artists-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الفنان أو المدرسة أو الجنسية أو اسم لوحة..."
              className="h-11 rounded-xl bg-background pr-10 text-sm"
            />
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-muted-foreground">المنطقة</span>
              <LabChoice
                label="تصفية الفنانين حسب المنطقة"
                value={regionFilter}
                options={ARTIST_REGION_FILTERS}
                onChange={(v) => setRegionFilter(v as ArtistRegion | 'all')}
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-muted-foreground">العصر</span>
              <LabChoice
                label="تصفية الفنانين حسب العصر"
                value={eraFilter}
                options={ARTIST_ERA_FILTERS}
                onChange={(v) => setEraFilter(v as ArtistEra | 'all')}
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-muted-foreground">الحركة الفنية</span>
              <LabChoice
                label="تصفية الفنانين حسب الحركة الفنية"
                value={movementFilter}
                options={ARTIST_MOVEMENT_FILTERS}
                onChange={(v) => setMovementFilter(v as ArtistMovementGroup | 'all')}
              />
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-8 gap-1.5 rounded-xl text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>إعادة ضبط التصفية</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {filteredArtists.length === 0 ? (
        <Card className="rounded-3xl border border-border bg-card p-10 text-center">
          <Palette className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" aria-hidden="true" />
          <p className="text-sm font-bold text-foreground">لا يوجد فنانون مطابقون لخيارات البحث الحالية.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            جرّب تغيير العصر أو الحركة الفنية أو امسح كلمة البحث.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="mt-4 rounded-xl">
            عرض جميع الفنانين
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredArtists.map((artist) => (
            <button
              key={artist.id}
              type="button"
              onClick={() => setSelectedArtistId(artist.id)}
              className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card text-right shadow-sm transition hover:border-primary/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
                <ArtistPortrait
                  artist={artist}
                  failed={failedImages.has(artist.id)}
                  onError={() => markImageFailed(artist.id)}
                  className="transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute right-3 top-3">
                  <span className="rounded-full border border-border bg-card/90 px-2.5 py-1 text-[11px] font-bold text-foreground backdrop-blur-sm">
                    {artist.art_styleAr}
                  </span>
                </div>
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-card/90 px-2 py-0.5 font-mono font-bold text-foreground backdrop-blur-sm"
                    dir="ltr"
                  >
                    <Calendar className="h-3 w-3 text-primary" aria-hidden="true" />
                    {artist.birth_year}–{artist.death_year}
                  </span>
                  <span className="rounded-md border border-border/60 bg-card/90 px-2 py-0.5 font-semibold text-foreground backdrop-blur-sm">
                    {artist.nationalityAr}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div className="space-y-1">
                  <h3 className="text-base font-black text-foreground group-hover:text-primary">
                    {artist.nameAr}
                  </h3>
                  <p className="text-xs font-medium text-muted-foreground" dir="ltr">
                    {artist.name}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs">
                  <span className="font-bold text-primary">اقرأ الملف الفني</span>
                  <ArrowLeft
                    className="h-3.5 w-3.5 text-primary transition-transform group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ArtistsGallery;
