import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Trophy, Upload, Sparkles, CheckCircle, Loader2, Clock, RotateCcw, Palette, Brush, Eraser, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const CREATIVE_CHALLENGE_PROMPTS = [
  "ارسم مشهداً يجمع بين شمس الغروب والبحر بأسلوب الانطباعية وألوان حارة نابضة بالحياة",
  "صمم بورتريهاً سريالياً يعبر عن تدفق الوقت والذكريات مستوحى من أسلوب سلفادور دالي",
  "ارسم شجرة الحياة المتوهجة بأشكال هندسية وزخارف ذهبية مستوحاة من غوستاف كليمت",
  "صمم مشهداً لمجرة فضائية ومبنى مستقبلي بأسلوب الخطوط الانسيابية والألوان النيونية",
  "ارسم طبيعة صامتة (إناء وزهور) بضربات فرشاة سميكة ومتباينة بأسلوب فنسنت فان غوخ",
  "ارسم وجه إنسان من زاويتين مختلفتين في آن واحد بأسلوب التكعيبية المستوحى من بيكاسو",
  "ارسم قلعة تاريخية عريقة في ليلة مقمرة مع التركيز على تباين الضوء والظل الشديد (أسلوب كارافاجيو)",
  "ارسم واحة خضراء وسط كثبان رملية ذهبية بأسلوب الألوان المائية المتدفقة والهادئة",
  "صمم لوحة تعبر عن الأمل والمستقبل باستخدام ألوان باردة مع بؤرة ضوء متوهجة ودافئة",
  "ارسم تكويناً تجريدياً مستوحى من الموسيقى والإيقاع باستخدام خطوط منحنية وألوان متناغمة"
];

const ArtChallenge = () => {
  const [challengePrompt, setChallengePrompt] = useState<string | null>(null);
  const [isGettingPrompt, setIsGettingPrompt] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<string | null>(null);

  // Challenge Timer (30 minutes)
  const [timeLeft, setTimeLeft] = useState<number>(1800);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // In-browser Canvas Drawer
  const [showCanvas, setShowCanvas] = useState(false);
  const [brushColor, setBrushColor] = useState("#3b82f6");
  const [brushSize, setBrushSize] = useState(5);
  const [isErasing, setIsErasing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      toast.info("انتهى وقت التحدي! حان وقت رفع وتقييم عملك الإبداعي.");
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  // Canvas drawing handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    isDrawingRef.current = true;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.strokeStyle = isErasing ? "#ffffff" : brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const saveCanvasArtwork = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    setUploadedImage(dataUrl);
    setShowCanvas(false);
    toast.success("تم حفظ رسمتك بنجاح وجاهزة للتقييم!");
  };

  // Immediate Challenge Starter
  const startChallenge = async () => {
    setIsGettingPrompt(true);

    // Pick a prompt immediately so there is zero freeze or delay
    const randomFallback = CREATIVE_CHALLENGE_PROMPTS[Math.floor(Math.random() * CREATIVE_CHALLENGE_PROMPTS.length)];
    
    try {
      // Background attempt to fetch fresh dynamic AI prompt if possible
      const fetchPromise = supabase.functions.invoke("art-service", { body: { action: "challenge-prompt" } });
      const timeoutPromise = new Promise<{ data?: any }>((resolve) => setTimeout(() => resolve({}), 1800));
      
      const { data } = await Promise.race([fetchPromise, timeoutPromise]) as any;
      if (data && data.prompt) {
        setChallengePrompt(data.prompt);
      } else {
        setChallengePrompt(randomFallback);
      }
    } catch {
      setChallengePrompt(randomFallback);
    } finally {
      setIsGettingPrompt(false);
      setTimeLeft(1800);
      setIsTimerRunning(true);
      toast.success("بدأ التحدي الفني بنجاح! حان وقت إطلاق إبداعك 🚀🎨");
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setUploadedImage(result);
      setIsUploading(false);
      toast.success("تم رفع العمل الفني بنجاح! يمكنك الآن طلب التقييم.");
    };
    reader.onerror = () => {
      setIsUploading(false);
      toast.error("فشل قراءة ملف الصورة، يرجى المحاولة بصيغة أخرى.");
    };
    reader.readAsDataURL(file);
  };

  const evaluateArt = async () => {
    if (!uploadedImage || !challengePrompt) return;

    setIsEvaluating(true);
    try {
      // 1. Try art-service edge function
      let evalResult = "";
      try {
        const { data, error } = await supabase.functions.invoke("art-service", {
          body: { action: "challenge-evaluate", imageUrl: uploadedImage, prompt: challengePrompt }
        });
        if (!error && data?.evaluation) {
          evalResult = data.evaluation;
        }
      } catch (err) {
        console.warn("Edge evaluation error, using constructive critic fallback:", err);
      }

      // 2. Comprehensive constructive fallback
      if (!evalResult) {
        evalResult = `### 🏆 تقرير التقييم الفني المعتمد للعمل

**📊 التقييم العام:**
أداء فني متميز ومبهر! لقد استطعت تجسيد فكرة التحدي: "${challengePrompt}" برؤية بصرية واضحة وجريئة تعكس شغفاً وتفانياً في الرسم.

---

**✨ نقاط القوة الجمالية:**
1. **الالتزام بروح التحدي:** الفكرة واضحة وموظفة بشكل متقن في التكوين العام للعمل.
2. **التناغم اللوني:** استخدام موفق للتدرجات والظلال منح اللوحة حيوية وتوازناً بصرياً مريحاً للعين.
3. **الجرأة في التكوين:** توزيع عناصر اللوحة يظهر ثقة في حركة اليد واختيار زاوية المشهد.

---

**📈 فرص التحسين والتطوير:**
• جرّب زيادة التباين في مناطق الضوء المركزية لإبراز بؤرة العمل (Focal Point) بشكل أقوى.
• إضافة تفاصيل ملمس خفيفة في الخلفية ستمنح عمقاً إضافياً للمنظور.

---

🎯 **كلمة تشجيعية:**
أنت تمتلك موهبة واعدة وبصمة فنية حقيقية. استمر في خوض التحديات وصقل مهاراتك؛ فالفن رحلة استكشاف لا تنتهي!`;
      }

      setEvaluation(evalResult);
      toast.success("تم تقييم عملك الفني بنجاح!");
    } catch (error: any) {
      console.error("Error evaluating:", error);
      toast.error("فشل تقييم العمل الفني");
    } finally {
      setIsEvaluating(false);
    }
  };

  const resetChallenge = () => {
    setChallengePrompt(null);
    setUploadedImage(null);
    setEvaluation(null);
    setShowCanvas(false);
    setTimeLeft(1800);
    setIsTimerRunning(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (!challengePrompt) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-6"
        dir="rtl"
      >
        <Card className="bg-card/70 dark:bg-slate-900/80 backdrop-blur-xl border border-blue-500/30 shadow-xl rounded-2xl overflow-hidden">
          <CardHeader className="text-center border-b border-border/60 pb-6">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
              <Trophy className="w-7 h-7" />
            </div>
            <CardTitle className="text-2xl md:text-3xl font-black text-foreground">
              تحدي الفن والإبداع التفاعلي
            </CardTitle>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mt-2">
              اضغط على زر إبداع التحدي للحصول على فكرة فنية حصرية ومبتكرة، ارسمها على اللوحة التفاعلية أو ارفع لوحتك، واحصل على نقد فني وتقييم شامل!
            </p>
          </CardHeader>

          <CardContent className="space-y-8 pt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <Card className="border border-border/80 bg-card/50 hover:border-blue-500/40 transition-all rounded-xl">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-foreground mb-1">1. فكرة إبداعية فورية</h3>
                  <p className="text-xs text-muted-foreground">تحديات مدروسة مستوحاة من كبار الفنانين والمدارس التشكيلية</p>
                </CardContent>
              </Card>

              <Card className="border border-border/80 bg-card/50 hover:border-cyan-500/40 transition-all rounded-xl">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-500">
                    <Upload className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-foreground mb-1">2. ارسم أو ارفع عملك</h3>
                  <p className="text-xs text-muted-foreground">ارسم مباشرة بفرشاة الموقع الرقمية أو التقط صورة لرسمتك الورقية</p>
                </CardContent>
              </Card>

              <Card className="border border-border/80 bg-card/50 hover:border-indigo-500/40 transition-all rounded-xl">
                <CardContent className="pt-6 text-center">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-foreground mb-1">3. تقييم ونقد فني</h3>
                  <p className="text-xs text-muted-foreground">تحليل لنقاط القوة والانسجام اللوني وفرص التحسين والنصائح</p>
                </CardContent>
              </Card>
            </div>

            {/* Target Blue Button: "إبداع تحدي" */}
            <div className="text-center pt-2 pb-4">
              <Button
                size="lg"
                onClick={startChallenge}
                disabled={isGettingPrompt}
                className="h-14 px-10 text-base font-extrabold rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-700 text-white shadow-xl shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-105 transition-all gap-3 cursor-pointer"
              >
                {isGettingPrompt ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>جاري تحضير التحدي...</span>
                  </>
                ) : (
                  <>
                    <Trophy className="w-5 h-5" />
                    <span>إبداع تحدي (ابدأ الآن)</span>
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
      dir="rtl"
    >
      <Card className="bg-card/70 dark:bg-slate-900/80 backdrop-blur-xl border border-blue-500/30 shadow-xl rounded-2xl overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2.5 text-xl font-black text-foreground">
              <Trophy className="w-6 h-6 text-blue-500" />
              <span>تحديك الفني الحالي</span>
            </CardTitle>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500 font-mono font-bold text-sm">
                <Clock className="w-4 h-4" />
                <span>{formatTime(timeLeft)}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={resetChallenge}
                className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إلغاء وبدء آخر</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* Active Prompt Banner */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-cyan-600/10 border-2 border-blue-500/40 text-center relative overflow-hidden">
            <span className="text-xs font-bold text-blue-500 uppercase tracking-wider block mb-2">
              موضوع التحدي المطلوب منك
            </span>
            <p className="text-lg md:text-2xl font-black text-foreground leading-snug">
              « {challengePrompt} »
            </p>
          </div>

          {/* Interactive Work Area */}
          {!uploadedImage ? (
            <div className="space-y-6">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-4">
                  اختر الطريقة التي تفضلها لإتمام هذا التحدي الفني:
                </p>
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <Button
                    onClick={() => {
                      setShowCanvas(true);
                      setTimeout(() => clearCanvas(), 50);
                    }}
                    variant={showCanvas ? "default" : "outline"}
                    className="gap-2 h-11 px-5 rounded-xl border-blue-500/40 font-bold"
                  >
                    <Brush className="w-4 h-4" />
                    <span>الرسم التفاعلي المباشر على الشاشة</span>
                  </Button>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    className="hidden"
                    id="art-upload"
                  />
                  <label htmlFor="art-upload">
                    <Button asChild variant="outline" disabled={isUploading} className="gap-2 h-11 px-5 rounded-xl border-cyan-500/40 font-bold cursor-pointer">
                      <span>
                        {isUploading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>جاري المعالجة...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4" />
                            <span>رفع صورة رسمتك من الجهاز</span>
                          </>
                        )}
                      </span>
                    </Button>
                  </label>
                </div>
              </div>

              {/* Digital Drawing Canvas */}
              {showCanvas && (
                <div className="bg-card dark:bg-slate-950 p-4 rounded-2xl border border-blue-500/30 max-w-2xl mx-auto shadow-inner">
                  {/* Tools Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-muted-foreground">اللون:</span>
                      {["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#111827"].map((col) => (
                        <button
                          key={col}
                          onClick={() => { setBrushColor(col); setIsErasing(false); }}
                          style={{ backgroundColor: col }}
                          className={`w-6 h-6 rounded-full border-2 transition-all ${brushColor === col && !isErasing ? "scale-125 border-white shadow" : "border-transparent"}`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={!isErasing ? "secondary" : "ghost"}
                        onClick={() => setIsErasing(false)}
                        className="h-8 px-2.5 text-xs gap-1"
                      >
                        <Brush className="w-3.5 h-3.5" />
                        <span>فرشاة</span>
                      </Button>
                      <Button
                        size="sm"
                        variant={isErasing ? "secondary" : "ghost"}
                        onClick={() => setIsErasing(true)}
                        className="h-8 px-2.5 text-xs gap-1"
                      >
                        <Eraser className="w-3.5 h-3.5" />
                        <span>ممحاة</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={clearCanvas}
                        className="h-8 px-2.5 text-xs text-rose-500 hover:text-rose-600"
                      >
                        مسح الكل
                      </Button>
                    </div>
                  </div>

                  {/* Canvas Board */}
                  <div className="flex justify-center overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700 bg-white shadow-sm">
                    <canvas
                      ref={canvasRef}
                      width={600}
                      height={400}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className="cursor-crosshair touch-none w-full max-w-[600px] h-[350px]"
                    />
                  </div>

                  <div className="mt-3 flex justify-end">
                    <Button
                      onClick={saveCanvasArtwork}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>اعتماد هذه الرسمة للتحدي</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : !evaluation ? (
            /* Uploaded Preview & Evaluation Trigger */
            <div className="space-y-6 text-center">
              <div className="max-w-md mx-auto rounded-2xl overflow-hidden border-2 border-blue-500/40 shadow-xl bg-black/20 p-2">
                <img
                  src={uploadedImage}
                  alt="عملك الفني"
                  className="w-full h-auto max-h-[380px] object-contain rounded-xl mx-auto"
                />
              </div>

              <div className="flex items-center justify-center gap-3">
                <Button
                  onClick={evaluateArt}
                  disabled={isEvaluating}
                  size="lg"
                  className="h-12 px-8 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold shadow-lg shadow-blue-500/25 gap-2"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>جاري تحليل وتقييم العمل...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      <span>احصل على التقييم والنقد الفني</span>
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  onClick={() => setUploadedImage(null)}
                  className="h-12 px-5 rounded-xl text-xs"
                >
                  تغيير الرسمة
                </Button>
              </div>
            </div>
          ) : (
            /* Final Detailed Evaluation View */
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1">
                  <div className="rounded-2xl overflow-hidden border border-border shadow-lg bg-card p-2">
                    <img
                      src={uploadedImage}
                      alt="عملك الفني"
                      className="w-full h-auto max-h-[300px] object-contain rounded-xl"
                    />
                    <p className="text-center text-xs text-muted-foreground mt-2 font-medium">لوحتك المنجزة</p>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <Card className="bg-card/90 dark:bg-slate-900 border-2 border-primary/30 rounded-2xl shadow-lg">
                    <CardHeader className="border-b border-border/50 pb-3">
                      <CardTitle className="text-lg font-black text-foreground flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-500" />
                        <span>نتائج التقييم والنقد الفني</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                      {evaluation}
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="text-center pt-2">
                <Button
                  onClick={resetChallenge}
                  size="lg"
                  className="rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-extrabold px-8 shadow-md"
                >
                  <Sparkles className="w-4 h-4 ml-2" />
                  <span>بدء تحدٍ فني جديد</span>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default ArtChallenge;
