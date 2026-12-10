import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Lightbulb, ChevronDown, Sparkles, Search, BookmarkCheck, Palette, Layers, Compass, Sun } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Tip {
  id: number;
  title: string;
  category: "basics" | "light_shadow" | "colors" | "composition" | "mindset";
  categoryAr: string;
  icon: string;
  details: string;
  proAdvice?: string;
}

const tips: Tip[] = [
  {
    id: 1,
    title: "ارسم كل يوم لتحسين مهاراتك (عضلة العين واليد)",
    category: "basics",
    categoryAr: "الأساسيات والمهارة",
    icon: "🎨",
    details: "الممارسة اليومية هي المفتاح الجوهري لتطوير مهاراتك. حتى 15 إلى 20 دقيقة يومياً من التخطيط السريع (Sketching) تحدث فرقاً نوعياً متراكماً مع الوقت.",
    proAdvice: "احتفظ بدفتر جيب معك أينما ذهبت لرسم ما تراه حولك بشكل فوري وسريع."
  },
  {
    id: 2,
    title: "لا تخف من الأخطاء - كل خطأ يعلمك زاوية جديدة",
    category: "mindset",
    categoryAr: "العقلية والشغف",
    icon: "💡",
    details: "الأخطاء جزء طبيعي بل ضروري من مسار التعلم. كل فنان عظيم مر بآلاف اللوحات الفاشلة والتجارب قبل أن يصل لبصمته الخالدة.",
    proAdvice: "لا تمزق الصفحة التي أخطأت فيها، بل قارنها برسمتك التالية لتلاحظ التطور بعينيك."
  },
  {
    id: 3,
    title: "استخدم الضوء والظل لإظهار العمق ثلاثي الأبعاد",
    category: "light_shadow",
    categoryAr: "الضوء والمنظور",
    icon: "☀️",
    details: "الظلال والإضاءة تنقل اللوحة من مسطح ثنائي الأبعاد إلى مجسم حي. تعلم كيف يتفاعل الضوء الساقط والظل الحقيقي والظل المنعكس مع الأسطح المختلفة.",
    proAdvice: "حدد دائماً نقطة مصدر الضوء بدقة قبل البدء بلمسات التظليل."
  },
  {
    id: 4,
    title: "تعلم المنظور ونقاط التلاشي قبل التفاصيل الدقيقة",
    category: "light_shadow",
    categoryAr: "الضوء والمنظور",
    icon: "📐",
    details: "فهم المنظور الأساسي (نقطة ونقطتا تلاشي وخط الأفق) يجعل رسوماتك للمباني والمشاهد واقعية ومتسقة بصرياً دون اعوجاج غير مقصود.",
    proAdvice: "تأكد من أن جميع خطوط العمق تلتقي في نقطة التلاشي على خط الأفق."
  },
  {
    id: 5,
    title: "ارسم من الحياة والطبيعة الحية وليس من الذاكرة فقط",
    category: "basics",
    categoryAr: "الأساسيات والمهارة",
    icon: "👁️",
    details: "الرسم من المشاهدة المباشرة يساعد دماغك على ملاحظة التفاصيل والانحناءات الدقيقة التي قد يختصرها العقل أو يخطئ فيها عند الاعتماد على الذاكرة المجردة.",
    proAdvice: "ضع إبريقاً أو تفاحة أمامك على الطاولة وحاول رسمها بضوء المصباح مباشرة."
  },
  {
    id: 6,
    title: "جرب مواد ووسائط مختلفة لتكتشف شغفك وبصمتك",
    category: "colors",
    categoryAr: "الألوان والوسائط",
    icon: "✏️",
    details: "لا تحصر نفسك في أداة واحدة. جرب أقلام الرصاص، الفحم النباتي، الباستيل، الألوان المائية (Watercolors)، والأكريليك والزيتي. لكل وسيط روحه ومزاياه.",
    proAdvice: "الألوان المائية تعلمك التلقائية والخفة، بينما الزيتي يمنحك متسعاً طويلاً للتعديل والمزج."
  },
  {
    id: 7,
    title: "ادرس أعمال الأساتذة العظماء وحلل أساليبهم",
    category: "mindset",
    categoryAr: "العقلية والشغف",
    icon: "🎭",
    details: "تمعن في كيفية معالجة دافنشي للنعومة، أو ضربات فان غوخ الحيوية، أو إضاءة رامبرانت المسرحية. الاستلهام والتعلم يختلف تماماً عن التقليد الأعمى.",
    proAdvice: "اختر لوحة كلاسيكية وحاول إعادة رسم قسم صغير منها لفهم ترتيب طبقات اللون."
  },
  {
    id: 8,
    title: "خذ فترات استراحة وانظر للعمل في المرآة",
    category: "basics",
    categoryAr: "الأساسيات والمهارة",
    icon: "⏸️",
    details: "بعد ساعات من الرسم يعتاد الدماغ على الأخطاء البصرية. الابتعاد لدقائق أو النظر للرسمة منعكسة في المرآة يكشف فوراً أي خلل في النسب والتناظر.",
    proAdvice: "التقط صورة لرسمتك بهاتفك واعكسها أفقياً، ستلاحظ التناظر بوضوح مذهل!"
  },
  {
    id: 9,
    title: "استخدم دائرة الألوان والتناغم اللوني بهدف",
    category: "colors",
    categoryAr: "الألوان والوسائط",
    icon: "🌈",
    details: "تعلم علاقات الألوان المتكاملة (Complementary) مثل الأزرق والبرتقالي، والمتناغمة (Analogous) المتقاربة. الألوان المتضادة تخلق صدمة وتوهجاً بصرياً قوياً.",
    proAdvice: "استخدم لوناً حاراً بارزاً واحداً فقط في اللوحة ليكون محط جذب النظر الرئيسي."
  },
  {
    id: 10,
    title: "درّب يدك بخطوط حرة وسريعة قبل الرسم (الإحماء)",
    category: "basics",
    categoryAr: "الأساسيات والمهارة",
    icon: "✋",
    details: "مثل الرياضي قبل المباراة، يحتاج الرسام لدقائق إحماء لحركة المعصم والكتف عبر رسم دوائر متداخلة وخطوط مائلة وسريعة لبناء ثقة اليد.",
    proAdvice: "ارسم بحركة ذراعك كاملة من الكتف وليس فقط بحركة أصابع اليد لتحصل على خطوط ناعمة وممدودة."
  },
  {
    id: 11,
    title: "ركز على التكوين العام (Composition) وقاعدة الأثلاث",
    category: "composition",
    categoryAr: "التكوين والتصميم",
    icon: "🖼️",
    details: "قاعدة الأثلاث (Rule of Thirds) بتوزيع العناصر عند تقاطعات شبكة 3×3 تمنح المشهد حيوية وجاذبية بصرية أعلى بكثير من وضع العنصر في المنتصف دوماً.",
    proAdvice: "خطط لتوزيع الكتل والكتلة السالبة (الفراغ) بخطوط باهتة خفيفة قبل أي تلوين."
  },
  {
    id: 12,
    title: "احتفظ بدفتر اسكتشات مؤرخ لتشهد نموك المذهل",
    category: "mindset",
    categoryAr: "العقلية والشغف",
    icon: "📓",
    details: "دفتر الرسم هو مرآة رحلتك الفنية. احتفظ برسوماتك القديمة وسجل التاريخ عليها. مراجعتها بعد 6 أشهر ستمنحك دفعة ثقة واعتزاز بتطور مستواك.",
    proAdvice: "لا تمزق أي صفحة من دفتر الاسكتش، حتى الخربشات البسيطة هي بذور لأفكار قادمة."
  },
  {
    id: 13,
    title: "تعلم تفكيك الأشكال المعقدة إلى مجسمات هندسية أولية",
    category: "basics",
    categoryAr: "الأساسيات والمهارة",
    icon: "👀",
    details: "رأس الإنسان، السيارة، الشجرة، كلها تبدأ في التخطيط من أشكال بسيطة: كرة، أسطوانة، مكعب، ومخروط. بناء الهيكل البسيط أولاً يضمن دقة النسب.",
    proAdvice: "انظر لأي جسم معقد وتخيل الصندوق ثلاثي الأبعاد الذي يحيط به بالكامل."
  },
  {
    id: 14,
    title: "لا تعتمد على الأدوات الباهظة - مهارة الرسام هي الأساس",
    category: "mindset",
    categoryAr: "العقلية والشغف",
    icon: "💰",
    details: "قلم رصاص بسيط وورقة عادية كافيان تماماً لصناعة تحفة فنية. الأدوات الاحترافية مساعدة وممتعة، لكنها لا تغني عن التدريب وفهم القواعد البصرية.",
    proAdvice: "أتقن الرسم بقلم رصاص واحد بدرجات ضغط مختلفة قبل شراء علبة أقلام كاملة."
  },
  {
    id: 15,
    title: "تعلم خلط وصنع درجات الألوان بنفسك من الأساسيات",
    category: "colors",
    categoryAr: "الألوان والوسائط",
    icon: "🎨",
    details: "الألوان الأساسية الثلاثة (الأحمر، الأصفر، الأزرق) مع الأبيض يمكنها توليد آلاف الدرجات الحيوية. خلط الألوان بنفسك يعلمك درجة التشبع ودرجة الحرارة.",
    proAdvice: "لإطفاء حدة لون ساطع دون تغميقه بالأسود، امزجه بقطرة صغيرة من لونه المكمل المقابل."
  },
  {
    id: 16,
    title: "استخدم الممحاة كأداة للرسم وإضافة الإضاءة",
    category: "light_shadow",
    categoryAr: "الضوء والمنظور",
    icon: "🧹",
    details: "الممحاة المعجونية (Kneaded Eraser) ليست أداة لتصحيح الخطأ فقط، بل أداة سحرية لنحت بؤر الضوء الساطعة، وتخفيف تدرجات الظلال برقة ونعومة.",
    proAdvice: "شكل رأس الممحاة المعجونية كسن القلم لسحب خطوط ضوء بيضاء وسط الشعر والملامح المظللة."
  },
  {
    id: 17,
    title: "ارسم تحت إضاءة طبيعية واضحة عندما تتاح لك الفرصة",
    category: "basics",
    categoryAr: "الأساسيات والمهارة",
    icon: "☀️",
    details: "الإضاءة الصفراء الخافتة تخدع العين في تقييم دفء وبرودة الألوان الحقيقية. ضوء النهار الموزع من نافذة شمالية هو المعيار المثالي لمرسم الفنانين.",
    proAdvice: "إذا كنت ترسم ليلاً، استخدم مصباح إضاءة نهارية بيضاء (Daylight 5000K) لتفادي خداع الألوان."
  },
  {
    id: 18,
    title: "شارك أعمالك واطلب النقد البنّاء من أصحاب الخبرة",
    category: "mindset",
    categoryAr: "العقلية والشغف",
    icon: "💬",
    details: "عرض أعمالك في معارض المدرسة أو مجتمعات الفنون التفاعلية يكسر حاجز الخوف، ويمنحك رؤى وتوجيهات عملية لتجاوز نقاط ضعفك.",
    proAdvice: "اسأل المشاهد: «ما هو أول ما لفت نظرك في اللوحة؟» لتعرف أين تستقر عينه في التكوين."
  },
  {
    id: 19,
    title: "ارسم ما تحبه بشغف وتجنب الرسم فقط لإرضاء التوقعات",
    category: "mindset",
    categoryAr: "العقلية والشغف",
    icon: "❤️",
    details: "الشغف الصادق هو الوقود الحقيقي للإبداع. اللوحة التي ترسمها وأنت متحمس لموضوعها تفيض بطاقة وحرارة يشعر بها كل من يتأملها.",
    proAdvice: "اختر مواضيع تهمك شخصياً: الطبيعة، الفضاء، الخيال العلمي، العمارة، أو وجوه من تحب."
  },
  {
    id: 20,
    title: "كن صبوراً - الفن بناء تراكمي كالشجرة الطيبة",
    category: "mindset",
    categoryAr: "العقلية والشغف",
    icon: "⏳",
    details: "التطور الفني لا يقاس بالأيام بل بالاستمرارية عبر الأشهر والسنوات. استمتع بكل لمسة فرشاة وكل رسمة جديدة، واعتبر التعلم رحلة حياة ملهمة.",
    proAdvice: "احتفل بكل خطوة جديدة تخطوها، فكل لوحة ترسمها تقربك من إتقانك واحترافك."
  }
];

const DrawingTips = () => {
  const [openTips, setOpenTips] = useState<Set<number>>(new Set([1, 3]));
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = [
    { id: "all", label: "جميع النصائح", icon: Palette },
    { id: "basics", label: "الأساسيات والمهارة", icon: Layers },
    { id: "light_shadow", label: "الضوء والمنظور", icon: Sun },
    { id: "colors", label: "الألوان والوسائط", icon: Sparkles },
    { id: "composition", label: "التكوين والتصميم", icon: Compass },
    { id: "mindset", label: "العقلية والشغف", icon: BookmarkCheck },
  ];

  const filteredTips = useMemo(() => {
    return tips.filter((tip) => {
      const matchesCategory = selectedCategory === "all" || tip.category === selectedCategory;
      const matchesSearch =
        tip.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tip.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (tip.proAdvice && tip.proAdvice.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const toggleTip = (id: number) => {
    setOpenTips((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const expandAll = () => {
    setOpenTips(new Set(filteredTips.map((t) => t.id)));
  };

  const collapseAll = () => {
    setOpenTips(new Set());
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
      dir="rtl"
    >
      <Card className="bg-card border border-border shadow-sm rounded-3xl overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="afaq-on-color w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-sm"
                style={{ background: "linear-gradient(135deg, hsl(var(--chart-5)), hsl(var(--gold)))" }}
              >
                <Lightbulb className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-2xl md:text-3xl font-black text-foreground">
                  20 نصيحة ذهبية للرسم والفنون التشكيلية
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  دليل إرشادي شامل لتطوير موهبتك وإتقان أدوات وتقنيات الرسم والتلوين والمنظور
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={expandAll} className="text-xs h-9 rounded-xl">
                فتح الكل
              </Button>
              <Button variant="ghost" size="sm" onClick={collapseAll} className="text-xs h-9 rounded-xl">
                طي الكل
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* Quick Search and Category Filter */}
          <div className="space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute inset-y-0 right-3.5 my-auto w-4 h-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في النصائح (مثال: تظليل، ألوان، منظور، فرشاة، أخطاء)..."
                className="pr-10 h-11 bg-background/50 border-border/80 focus:border-primary text-sm rounded-xl"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <Button
                  key={cat.id}
                  variant={selectedCategory === cat.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`text-xs h-8 rounded-lg gap-1.5 transition-all ${
                    selectedCategory === cat.id
                      ? "bg-primary text-primary-foreground font-bold shadow-sm"
                      : "bg-card/50 hover:bg-card border-border/70 text-foreground"
                  }`}
                >
                  <cat.icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Tips List */}
          <div className="space-y-3">
            {filteredTips.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Lightbulb className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>لم نجد نصائح تطابق بحثك. جرّب كلمات أخرى!</p>
              </div>
            ) : (
              filteredTips.map((tip) => {
                const isOpen = openTips.has(tip.id);
                return (
                  <Collapsible
                    key={tip.id}
                    open={isOpen}
                    onOpenChange={() => toggleTip(tip.id)}
                  >
                    <Card
                      className={`border transition-all rounded-xl overflow-hidden ${
                        isOpen
                          ? "border-primary/50 bg-card shadow-sm"
                          : "border-border/70 hover:border-primary/30 bg-card/60 hover:bg-card"
                      }`}
                    >
                      <CollapsibleTrigger className="w-full text-right p-4 cursor-pointer">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl p-2 rounded-xl bg-background/60 shadow-sm border border-border/50">
                              {tip.icon}
                            </span>
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className="text-[10px] py-0 px-2 border-primary/30 text-primary">
                                  {tip.categoryAr}
                                </Badge>
                                <span className="text-[11px] text-muted-foreground font-mono">
                                  #{tip.id}
                                </span>
                              </div>
                              <h3 className="font-bold text-foreground text-sm md:text-base leading-snug">
                                {tip.title}
                              </h3>
                            </div>
                          </div>

                          <ChevronDown
                            className={`w-5 h-5 text-muted-foreground transition-transform duration-200 shrink-0 ${
                              isOpen ? "transform rotate-180 text-primary" : ""
                            }`}
                          />
                        </div>
                      </CollapsibleTrigger>

                      <CollapsibleContent>
                        <CardContent className="pt-0 pb-4 px-4 pr-16 text-right space-y-3 border-t border-border/40 mt-1">
                          <p className="text-sm text-foreground/80 leading-relaxed pt-3">
                            {tip.details}
                          </p>

                          {tip.proAdvice && (
                            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 flex items-start gap-2.5 text-xs text-foreground">
                              <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold text-primary block mb-0.5">نصيحة المحترفين:</span>
                                <span className="text-muted-foreground leading-normal">{tip.proAdvice}</span>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default DrawingTips;
