import { useState } from "react";
import { motion } from "framer-motion";
import { Bot, Send, Sparkles, Palette, HelpCircle, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { searchArtistKnowledge, FAMOUS_ARTISTS } from "@/data/artistsData";
import { geminiRequest } from "@/services/geminiTransport";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const AIForArt = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `مرحباً بك في مرشد الذكاء الاصطناعي للفن والتصميم! 🎨✨\n\nأنا هنا للإجابة عن جميع استفساراتك حول:\n• **سير كبار الفنانين العالميين** (دافنشي، فان غوخ، بيكاسو، مونيه، دالي، مايكل أنجلو وغيرهم).\n• **المدارس والحركات الفنية** (النهضة، الانطباعية، التكعيبية، السريالية، التعبيرية).\n• **تقنيات الرسم والتلوين**، ونظرية الألوان، والمنظور، والتظليل.\n\nتفضل بسؤالك أو اختر أحد الأسئلة المقترحة أدناه!`
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const suggestedQuestions = [
    "من هو ليوناردو دافنشي وما أهم لوحاته وتقنياته؟",
    "ما هي قصة فنسنت فان غوخ ولوحة ليلة النجوم؟",
    "كيف ابتكر بابلو بيكاسو المدرسة التكعيبية؟",
    "ما الفرق بين المدرسة الانطباعية والمدرسة السريالية؟",
    "من هي فريدا كاهلو وما يميز بورتريهاتها الذاتية؟",
    "كيف أتقن التظليل واستخدام الضوء والظل في الرسم؟",
  ];

  const generateLocalArtResponse = (query: string): string => {
    // 1. Direct artist match
    const artistKnowledge = searchArtistKnowledge(query);
    if (artistKnowledge) {
      return artistKnowledge;
    }

    const q = query.toLowerCase();

    // 2. Artistic schools
    if (q.includes("انطباع") || q.includes("impression")) {
      return `### 🌸 المدرسة الانطباعية (Impressionism)

**النشأة والتعريف:**
ظهرت في فرنسا في أواخر القرن التاسع عشر (حوالي 1870)، وكان هدفها التحرر من القيود الأكاديمية الصارمة ورسم تأثيرات الضوء الطبيعي المتغير في الهواء الطلق (*En plein air*).

---

#### 🌟 أبرز رواد الانطباعية:
1. **كلود مونيه (Claude Monet):** رائد الحركة وصاحب لوحة «انطباع شروق الشمس» وسلسلة زنابق الماء.
2. **بيير أوغست رينوار (Pierre-Auguste Renoir):** اشتُهر برسم المشاهد الاجتماعية المبهجة وحركة الضوء على الأجساد.
3. **إدغار ديغا (Edgar Degas):** عُرف برسم راقصات الباليه والحركة الحية.
4. **كميل بيسارو (Camille Pissarro):** عميد الانطباعيين ورسام الحقول والمدن.

---

#### 🖌️ الخصائص والتقنيات:
• ضربات فرشاة قصيرة وسريعة وغير مدموجة تماماً لتسمح للعين بدمج الألوان بصرياً.
• تجنب استخدام اللون الأسود الخالص للظلال، واستبداله بتدرجات الأزرق والبنفسجي.
• التركيز على التقاط «اللحظة الهاربة» للضوء والطقس.`;
    }

    if (q.includes("تكعيب") || q.includes("cubism")) {
      return `### 📐 المدرسة التكعيبية (Cubism)

**النشأة والتعريف:**
حركة فنية ثورية انطلقت في باريس بين عامي (1907 - 1914) بقيادة **بابلو بيكاسو** و**جورج براك**. رفضت التكعيبية فكرة المنظور التقليدي للنهضة، واعتمدت تفكيك الأجسام إلى مساحات هندسية وإظهارها من زوايا متعددة في آن واحد.

---

#### 🌟 مراحل التكعيبية:
1. **التكعيبية التحليلية (1909 - 1912):** تفكيك كامل للأشكال بألوان هادئة ومونوكرومية (رماديات وبنيات).
2. **التكعيبية التركيبية (1912 - 1914):** إدخال خامات وأشكال جديدة، واستخدام تقنية الكولاج وقصاصات الورق.

---

#### 💡 نصيحة للرسم التكعيبي:
جرّب رسم إبريق أو وجه من زاويتين مختلفتين (جانبية وأمامية) في نفس الرسمة، ثم قسّم المساحات إلى خطوط مستقيمة ومثلثات مظللة.`;
    }

    if (q.includes("سريال") || q.includes("surreal")) {
      return `### 🕰️ المدرسة السريالية (Surrealism)

**النشأة والتعريف:**
حركة أدبية وفنية انطلقت في عشرينيات القرن العشرين، متأثرة بنظريات التحليل النفسي لسيغموند فرويد حول الأحلام والعقل الباطن (اللاوعي).

---

#### 🌟 أبرز رواد السريالية:
1. **سلفادور دالي (Salvador Dalí):** المشهور بساعاته الذائبة وتصوير الأحلام بدقة متناهية.
2. **رينيه ماغريت (René Magritte):** صاحب الأفكار الفلسفية البصرية المربكة (مثل لوحة «هذا ليس غليوناً»).
3. **ماكس إرنست (Max Ernst):** رائد تقنيات الفروتاج والكولاج السريالي.

---

#### 🎨 كيف ترسم عملاً سريالياً؟
اجمع بين عنصرين لا يمتان لبعضهما بصلة في بيئة غير مألوفة، مثل شجرة تنبت منها ساعات، أو سماء تمطر أسماكاً متوهجة!`;
    }

    if (q.includes("ظل") || q.includes("تظليل") || q.includes("ضوء")) {
      return `### 💡 أسرار التظليل والتحكم في الضوء والظل

1. **تحديد مصدر الضوء أولاً:** لا تبدأ بالتظليل قبل أن تضع علامة صغيرة لمصدر الضوء (يسار، يمين، أعلى).
2. **مناطق التظليل الخمس الأساسية:**
   • **النور الساطع (Highlight):** النقطة الأكثر إشراقاً وتترك بيضاء أو شبه بيضاء.
   • **درجات النصف (Mid-tones):** لون الجسم الحقيقي في الإضاءة المعتدلة.
   • **خط الظل الأساسي (Core Shadow):** أغمق منطقة ظل على الجسم نفسه.
   • **الضوء المنعكس (Reflected Light):** ضوء خافت ينعكس من السطح السفلي على حافة الظل.
   • **الظل الساقط (Cast Shadow):** الظل الذي يلقيه الجسم على الأرض، ويكون حاداً وقريباً من قاعدة الجسم.
3. **تدرج درجات الرصاص:** استخدم أقلام (2H, HB) للخطوط التمهيدية، و(2B, 4B, 6B) للظلال العميقة والتباين.`;
    }

    // 3. Generic comprehensive art response
    return `### 🎨 إجابة المرشد الفني: ${query}

الفن هو لغة عالمية تجمع بين الفكر الإنساني والمهارة التقنية والحس الجمالي.

#### 📌 النقاط الجوهرية حول هذا الموضوع:
1. **السياق التاريخي والجمالي:** كل حركة أو فنان يمثل ردة فعل أو تطويراً للأساليب السابقة، من واقعية عصر النهضة وصولاً لحرية الفن الحديث والمعاصر.
2. **التطبيق والممارسة العملية:** ينصح بدراسة أعمال كبار الأساتذة مثل ليوناردو دافنشي في التكوين الهرمي، ورامبرانت في الضوء الذهبي، وفان غوخ في الملمس اللوني الجريء.
3. **تطوير عين الفنان:** التدريب اليومي على الرسم من الطبيعة الحية وملاحظة تداخل الألوان وانعكاسات الضوء هو أساس تطور أي فنان.

---
💡 **يمكنك أيضاً السؤال عن أي فنان محدد بالاسم (مثل: دافنشي، بيكاسو، دالي، فان غوخ، مونيه) للحصول على ملفه وتاريخه ولوحاته بالتفصيل!**`;
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const query = input.trim();
    const userMessage: Message = { role: "user", content: query };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    let answerText = "";

    try {
      // 1. Try geminiRequest
      try {
        const req = await geminiRequest("gemini-1.5-flash", { stream: false });
        const res = await fetch(req.url, {
          method: "POST",
          headers: req.headers,
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `أنت معلم وناقد فني وخبير في تاريخ الفن والتصميم والمدارس التشكيلية.
أجب عن سؤال الطالب التالي بأسلوب تعليمي ثري ومنظم بالعناوين والنقاط باللغة العربية، وقدم معلومات دقيقة وشيقة عن الفنانين وسيرهم ولوحاتهم وتقنياتهم الفنية:
السؤال: "${query}"`
                  }
                ]
              }
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1024
            }
          })
        });

        if (res.ok) {
          const geminiData = await res.json();
          const candidateText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (candidateText && candidateText.trim().length > 20) {
            answerText = candidateText;
          }
        }
      } catch (geminiErr) {
        console.warn("Direct geminiRequest skipped:", geminiErr);
      }

      // 2. Try supabase edge function if geminiRequest didn't return text
      if (!answerText) {
        try {
          const { data, error } = await supabase.functions.invoke("art-service", {
            body: { action: "ai-assistant", question: query },
          });

          if (!error && data?.answer && !data.answer.includes("لم أتمكن")) {
            answerText = data.answer;
          }
        } catch (edgeErr) {
          console.warn("Edge function skipped:", edgeErr);
        }
      }

      // 3. Robust local educational engine fallback
      if (!answerText) {
        answerText = generateLocalArtResponse(query);
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: answerText,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      console.error("AI error:", error);
      const fallback = generateLocalArtResponse(query);
      setMessages((prev) => [...prev, { role: "assistant", content: fallback }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestedQuestion = (question: string) => {
    setInput(question);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
      dir="rtl"
    >
      <Card className="bg-card/70 dark:bg-slate-900/80 backdrop-blur-xl border border-primary/20 shadow-xl rounded-2xl overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-5">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2.5 text-xl md:text-2xl font-black text-foreground">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white shadow-md shadow-primary/20">
                <Bot className="w-6 h-6" />
              </div>
              <span>الذكاء الاصطناعي للفن والتصميم</span>
            </CardTitle>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              موسوعة الفنانين والتقنيات
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            اسأل عن أي فنان عالمي (سيرته، أسلوبه، لوحاته)، أو استفسر عن المدارس التشكيلية، ونظريات الألوان وتقنيات الرسم الاحترافية
          </p>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          {/* Quick Artist Tags */}
          <div className="bg-muted/40 p-3.5 rounded-xl border border-border/50">
            <span className="text-xs font-bold text-muted-foreground block mb-2 flex items-center gap-1">
              <Palette className="w-3.5 h-3.5 text-primary" />
              فنانون يمكنك السؤال عنهم فوراً:
            </span>
            <div className="flex flex-wrap gap-2">
              {FAMOUS_ARTISTS.slice(0, 8).map((artist) => (
                <button
                  key={artist.id}
                  onClick={() => handleSuggestedQuestion(`أخبرني بالتفصيل عن الفنان ${artist.nameAr} وأهم لوحاته وأسلوبه الفني`)}
                  className="px-2.5 py-1 text-xs rounded-lg bg-card hover:bg-primary hover:text-white border border-border/80 transition-colors font-medium shadow-sm"
                >
                  {artist.nameAr}
                </button>
              ))}
            </div>
          </div>

          {/* Suggested Questions Grid */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-primary" />
              أسئلة شائعة مقترحة:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {suggestedQuestions.map((question, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className="text-right justify-start h-auto py-2.5 px-3 text-xs bg-card/50 hover:bg-card border-border/70 hover:border-primary/50 text-foreground transition-all"
                  onClick={() => handleSuggestedQuestion(question)}
                >
                  <span className="truncate">{question}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Chat Messages */}
          <div className="space-y-4 max-h-[500px] min-h-[220px] overflow-y-auto p-4 rounded-xl bg-background/50 border border-border/50">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-4 shadow-sm ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-card dark:bg-slate-900 border border-border text-foreground rounded-bl-sm"
                  }`}
                >
                  <div className="text-sm whitespace-pre-wrap leading-relaxed">
                    {message.content}
                  </div>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-card dark:bg-slate-900 border border-border rounded-2xl p-4 flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce" />
                    <div className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce delay-100" />
                    <div className="w-2.5 h-2.5 bg-primary rounded-full animate-bounce delay-200" />
                  </div>
                  <span className="text-xs text-muted-foreground">جاري تحضير الإجابة الفنية...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Box */}
          <div className="flex gap-2">
            <Textarea
              placeholder="اكتب سؤالك عن أي فنان، حركة فنية، أو تقنية رسم هنا..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              className="min-h-[75px] max-h-[140px] bg-background/70 border-border/80 focus:border-primary text-foreground text-sm rounded-xl resize-none"
            />
            <Button
              onClick={handleSendMessage}
              disabled={loading || !input.trim()}
              className="self-end h-[75px] px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md shadow-primary/20 flex flex-col items-center justify-center gap-1"
            >
              <Send className="w-5 h-5 rotate-180" />
              <span className="text-xs">إرسال</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default AIForArt;
