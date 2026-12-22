import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LabToolCard } from '@/features/science-lab/LabToolCard';
import { LabChoice } from '@/features/science-lab/LabKit';
import { BTEC_TRACKS, btecToolPath, type BtecTrack } from './catalog';
import { btecToolsFor } from './registry';

const ALL = 'الكل';

/** The track's interactive tools as cards, filtered by topic. */
export const ToolGrid: React.FC<{ track: BtecTrack; exclude?: string }> = ({ track, exclude }) => {
  const [topic, setTopic] = useState<string>(ALL);
  const tools = btecToolsFor(track).filter((t) => t.id !== exclude);
  const topics = [ALL, ...new Set(tools.map((t) => t.topic))];
  return (
    <div className="space-y-4">
      <LabChoice label="موضوع الأداة" value={topic} onChange={setTopic} options={topics.map((t) => ({ id: t, label: t }))} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tools.filter((t) => topic === ALL || t.topic === topic).map((t) => (
          <LabToolCard key={t.id} tool={{ ...t, grades: t.topic }} accent={BTEC_TRACKS[track].accent} to={btecToolPath(t)} />
        ))}
      </div>
    </div>
  );
};

/** The same grid with its heading, for the track's main page. */
export const ToolSection: React.FC<{ track: BtecTrack }> = ({ track }) => (
  <section aria-labelledby="btec-tools" className="mb-10">
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <h2 id="btec-tools" className="flex items-center gap-3 text-xl font-black text-foreground">
        <span className="h-2 w-2 rotate-45 bg-gold" aria-hidden />
        {track === 'it' ? 'المختبر التقني' : 'المرسم التفاعلي'}
      </h2>
      <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">{btecToolsFor(track).length} أداة</span>
      <span aria-hidden className="h-px flex-1 bg-border" />
      <Link to={BTEC_TRACKS[track].tools} className="text-xs font-bold text-primary hover:underline">صفحة الأدوات</Link>
    </div>
    <ToolGrid track={track} />
  </section>
);
