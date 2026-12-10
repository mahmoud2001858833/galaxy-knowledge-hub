import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sparkles, Calendar, Palette, Info, ExternalLink } from "lucide-react";
import { FAMOUS_ARTISTS, ArtistData } from "@/data/artistsData";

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

const ArtistsGallery = () => {
  const [artists, setArtists] = useState<ArtistData[]>(FAMOUS_ARTISTS);

  useEffect(() => {
    const fetchArtists = async () => {
      try {
        const { data, error } = await supabase
          .from("artists")
          .select("*")
          .order("name");

        if (!error && data && data.length > 0) {
          const rows = data as RemoteArtistRow[];
          // Merge Supabase famous_works while strictly preserving curated Arabic metadata & verified PD portraits
          const merged: ArtistData[] = FAMOUS_ARTISTS.map((local) => {
            const remote = rows.find(
              (r) =>
                r.name.toLowerCase().includes(local.name.toLowerCase()) ||
                local.name.toLowerCase().includes(r.name.toLowerCase())
            );
            if (remote) {
              return {
                ...local,
                famous_works:
                  remote.famous_works && remote.famous_works.length > 0
                    ? remote.famous_works
                    : local.famous_works,
              };
            }
            return local;
          });

          setArtists(merged);
        }
      } catch {
        // Keep curated dataset on offline/error
      }
    };

    fetchArtists();
  }, []);

  return (
    <div className="space-y-6" dir="rtl">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <h2 className="text-2xl md:text-3xl font-extrabold text-foreground mb-2 flex items-center justify-center gap-2">
          <Palette className="w-7 h-7 text-primary" />
          <span>معرض كبار الفنانين العالميين</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          استكشف سير وإبداعات وأساليب عمالقة الفن عبر التاريخ، واطلع على صورهم الحقيقية وتقنياتهم التشكيلية وأشهر لوحاتهم
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6"
      >
        {artists.map((artist, idx) => (
          <Dialog key={artist.id || idx}>
            <DialogTrigger asChild>
              <motion.div
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
                className="cursor-pointer h-full"
              >
                <Card className="overflow-hidden h-full bg-card border border-border hover:border-primary/60 shadow-sm hover:shadow-xl hover:shadow-primary/10 transition-all rounded-3xl flex flex-col group">
                  {/* Artist Real Portrait Container */}
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
                    <img
                      src={artist.image_url}
                      alt={`بورتريه الفنان ${artist.nameAr} (${artist.name})`}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                      loading="lazy"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background/70 via-transparent to-transparent pointer-events-none" />

                    {/* Style badge */}
                    <div className="absolute top-3 right-3">
                      <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-card/90 backdrop-blur-md text-foreground border border-border shadow-sm">
                        {artist.art_styleAr}
                      </span>
                    </div>

                    {/* Era & nationality bar */}
                    <div className="absolute bottom-2.5 right-3 left-3 flex items-center justify-between text-foreground text-xs">
                      <span className="flex items-center gap-1 font-medium bg-card/90 border border-border/60 backdrop-blur-sm px-2 py-0.5 rounded-md">
                        <Calendar className="w-3 h-3 text-warning" />
                        {artist.birth_year} – {artist.death_year}م
                      </span>
                      <span className="text-[11px] font-semibold bg-card/90 border border-border/60 backdrop-blur-sm px-2 py-0.5 rounded-md">
                        {artist.nationalityAr}
                      </span>
                    </div>
                  </div>

                  {/* Artist Name & Info Clearly Below Portrait */}
                  <CardContent className="p-4 flex-1 flex flex-col justify-between text-center bg-card">
                    <div className="mb-3 space-y-1">
                      <h3 className="text-lg font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug">
                        {artist.nameAr}
                      </h3>
                      <p className="text-xs text-muted-foreground font-medium tracking-wide" dir="ltr">
                        {artist.name}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-border flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1 text-primary text-[11px] font-bold shrink-0">
                        <Info className="w-3.5 h-3.5" />
                        السيرة والأعمال
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-medium py-0.5 px-2 border-primary/30 text-foreground truncate max-w-[140px]"
                      >
                        {artist.famous_works?.[0] ? artist.famous_works[0].split("(")[0].trim() : "أعمال خالدة"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </DialogTrigger>

            <DialogContent
              className="max-w-2xl max-h-[88vh] overflow-y-auto bg-card text-foreground border border-border p-5 sm:p-6 rounded-3xl"
              dir="rtl"
            >
              <DialogHeader className="text-right border-b border-border pb-4">
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <Badge className="bg-primary/15 text-primary border-primary/30 hover:bg-primary/20">
                    {artist.art_styleAr}
                  </Badge>
                  <span className="text-xs text-muted-foreground font-medium">
                    {artist.nationalityAr} • {artist.birth_year} – {artist.death_year}م
                  </span>
                </div>
                <DialogTitle className="text-2xl md:text-3xl font-black text-foreground">
                  {artist.nameAr}
                  <span className="text-sm font-medium text-muted-foreground mr-2" dir="ltr">
                    ({artist.name})
                  </span>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-5 pt-4">
                {/* Portrait & Style Summary */}
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-stretch">
                  <div className="w-44 sm:w-48 aspect-[4/5] shrink-0 rounded-xl overflow-hidden border border-border bg-muted shadow-md">
                    <img
                      src={artist.image_url}
                      alt={`بورتريه الفنان ${artist.nameAr}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between bg-muted/40 border border-border rounded-xl p-4 space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-primary mb-1.5 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        السيرة الذاتية والأثر الفني
                      </h4>
                      <p className="text-sm text-foreground/90 leading-relaxed">
                        {artist.biography}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span>المدرسة: <strong className="text-foreground">{artist.art_styleAr} ({artist.art_style})</strong></span>
                      {artist.image_source && (
                        <a
                          href={artist.image_source}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <span>مصدر الصورة ({artist.image_license || "Public Domain"})</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Famous Works */}
                {artist.famous_works && artist.famous_works.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-foreground mb-2.5 flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-primary" />
                      أشهر اللوحات والأعمال الفنية الخالدة:
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {artist.famous_works.map((work, wIdx) => (
                        <div
                          key={wIdx}
                          className="bg-muted/50 border border-border rounded-lg p-2.5 text-xs text-foreground flex items-center gap-2"
                        >
                          <span className="w-5 h-5 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center text-[10px] shrink-0">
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
                  <div className="border-t border-border pt-4">
                    <h4 className="text-sm font-bold text-foreground mb-2">أبرز التقنيات والبصمات الفنية:</h4>
                    <div className="flex flex-wrap gap-2">
                      {artist.key_techniques.map((tech, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-3 py-1 bg-primary/10 border border-primary/25 rounded-full text-xs text-foreground font-medium"
                        >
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
