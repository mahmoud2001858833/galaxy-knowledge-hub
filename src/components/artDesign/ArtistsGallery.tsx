import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sparkles, Calendar, Globe, Palette, Info } from "lucide-react";
import { FAMOUS_ARTISTS, ArtistData } from "@/data/artistsData";

const ArtistsGallery = () => {
  const [artists, setArtists] = useState<ArtistData[]>(FAMOUS_ARTISTS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchArtists();
  }, []);

  const fetchArtists = async () => {
    try {
      const { data, error } = await supabase
        .from("artists")
        .select("*")
        .order("name");

      if (!error && data && data.length > 0) {
        // Merge Supabase data with our curated high-res Arabic artist dataset
        const merged: ArtistData[] = FAMOUS_ARTISTS.map(local => {
          const remote = data.find((r: any) => 
            r.name.toLowerCase().includes(local.name.toLowerCase()) || 
            local.name.toLowerCase().includes(r.name.toLowerCase())
          );
          if (remote) {
            return {
              ...local,
              famous_works: remote.famous_works && remote.famous_works.length > 0 ? remote.famous_works : local.famous_works
            };
          }
          return local;
        });

        // Add any unique remote artists if not in local
        data.forEach((remote: any) => {
          if (!merged.some(m => m.name.toLowerCase() === remote.name.toLowerCase())) {
            merged.push({
              id: remote.id,
              name: remote.name,
              nameAr: remote.name,
              birth_year: remote.birth_year || '',
              death_year: remote.death_year || '',
              nationality: remote.nationality || 'عالمي',
              nationalityAr: remote.nationality || 'عالمي',
              art_style: remote.art_style || 'فن تشكيلي',
              art_styleAr: remote.art_style || 'فن تشكيلي',
              image_url: remote.image_url || 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=600',
              artwork_sample: remote.image_url || 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=600',
              biography: remote.biography || 'فنان تشكيلي مبدع ترك بصمة خالدة في تاريخ الفنون.',
              famous_works: remote.famous_works || [],
              key_techniques: ['الرسم والتكوين الفني']
            });
          }
        });

        setArtists(merged);
      }
    } catch (e) {
      console.warn("Using curated artist dataset:", e);
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <h2 className="text-2xl md:text-3xl font-extrabold text-foreground mb-2 flex items-center justify-center gap-2">
          <Palette className="w-7 h-7 text-primary" />
          <span>معرض كبار الفنانين العالميين</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          استكشف سير وإبداعات وأساليب عمالقة الفن عبر التاريخ، واطلع على تقنياتهم التشكيلية وأشهر لوحاتهم
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
      >
        {artists.map((artist, idx) => (
          <Dialog key={artist.id || idx}>
            <DialogTrigger asChild>
              <motion.div
                whileHover={{ y: -6, scale: 1.02 }}
                transition={{ duration: 0.2 }}
                className="cursor-pointer h-full"
              >
                <Card className="overflow-hidden h-full bg-card/60 dark:bg-slate-900/70 border border-border/80 hover:border-primary/50 shadow-md hover:shadow-xl hover:shadow-primary/10 transition-all rounded-2xl flex flex-col group">
                  {/* Artist Visual / Background Container */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900">
                    <img
                      src={artist.image_url}
                      alt={artist.nameAr}
                      className="w-full h-full object-cover object-center group-hover:scale-110 transition-transform duration-500 ease-out"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                    
                    {/* Style tag floating over photo */}
                    <div className="absolute top-3 right-3">
                      <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20 shadow">
                        {artist.art_styleAr}
                      </span>
                    </div>

                    <div className="absolute bottom-2.5 right-3 left-3 flex items-center justify-between text-white/90 text-xs">
                      <span className="flex items-center gap-1 font-medium bg-black/40 backdrop-blur-sm px-2 py-0.5 rounded-md">
                        <Calendar className="w-3 h-3 text-primary" />
                        {artist.birth_year} - {artist.death_year}م
                      </span>
                      <span className="text-[11px] text-white/70 font-sans">
                        {artist.nationalityAr}
                      </span>
                    </div>
                  </div>

                  {/* Name Clearly Below The Image with Proper Typography */}
                  <CardContent className="p-4 flex-1 flex flex-col justify-between text-center bg-card">
                    <div className="mb-3">
                      <h3 className="text-lg font-black text-foreground group-hover:text-primary transition-colors tracking-tight mb-0.5">
                        {artist.nameAr}
                      </h3>
                      <p className="text-xs text-muted-foreground font-sans font-medium">
                        {artist.name}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1 text-primary text-[11px] font-semibold">
                        <Info className="w-3.5 h-3.5" />
                        عرض السيرة والأعمال
                      </span>
                      <Badge variant="outline" className="text-[10px] font-medium py-0 px-2 border-primary/30 text-primary">
                        {artist.famous_works?.[0] ? artist.famous_works[0].split('(')[0].trim() : 'أعمال خالدة'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </DialogTrigger>

            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-slate-950 text-white border border-primary/30 p-6 rounded-2xl" dir="rtl">
              <DialogHeader className="text-right border-b border-white/10 pb-4">
                <div className="flex items-center gap-2 mb-1">
                  <Badge className="bg-primary/20 text-primary border-primary/40">
                    {artist.art_styleAr}
                  </Badge>
                  <span className="text-xs text-white/60">
                    {artist.nationalityAr} • {artist.birth_year} - {artist.death_year}م
                  </span>
                </div>
                <DialogTitle className="text-2xl md:text-3xl font-black text-white">
                  {artist.nameAr}
                  <span className="text-sm font-normal text-white/60 mr-2 font-sans">
                    ({artist.name})
                  </span>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6 pt-4">
                {/* Visual Banner */}
                <div className="relative h-64 w-full rounded-xl overflow-hidden border border-white/10 shadow-lg">
                  <img
                    src={artist.image_url}
                    alt={artist.nameAr}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  <div className="absolute bottom-3 right-4 left-4">
                    <span className="text-xs text-primary font-bold block mb-1">المدرسة الفنية</span>
                    <h4 className="text-lg font-bold text-white">{artist.art_styleAr} ({artist.art_style})</h4>
                  </div>
                </div>

                {/* Biography */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-4">
                  <h4 className="text-sm font-bold text-primary mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    السيرة الذاتية والأثر الفني
                  </h4>
                  <p className="text-sm text-white/85 leading-relaxed">
                    {artist.biography}
                  </p>
                </div>

                {/* Famous Works */}
                {artist.famous_works && artist.famous_works.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-white mb-2.5 flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-primary" />
                      أشهر اللوحات والأعمال الفنية الخالدة:
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {artist.famous_works.map((work, wIdx) => (
                        <div key={wIdx} className="bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white/90 flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-primary/20 text-primary font-bold flex items-center justify-center text-[10px]">
                            {wIdx + 1}
                          </span>
                          <span>{work}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Key Techniques */}
                {artist.key_techniques && artist.key_techniques.length > 0 && (
                  <div className="border-t border-white/10 pt-4">
                    <h4 className="text-sm font-bold text-white mb-2">أبرز التقنيات والبصمات الفنية:</h4>
                    <div className="flex flex-wrap gap-2">
                      {artist.key_techniques.map((tech, tIdx) => (
                        <span key={tIdx} className="px-3 py-1 bg-primary/10 border border-primary/20 rounded-full text-xs text-primary-foreground font-medium">
                          • {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        ))}
      </motion.div>
    </div>
  );
};

export default ArtistsGallery;
