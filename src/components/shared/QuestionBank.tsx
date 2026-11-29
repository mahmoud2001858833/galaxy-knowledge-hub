import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { FileQuestion, Download, Loader2, Copy, Check, Sparkles } from 'lucide-react';
import {
  DifficultyLevel,
  ScienceGeneratedQuestion,
  ScienceSubject,
  generateScienceQuestions,
} from '@/services/scienceQuestionService';

interface QuestionBankProps {
  subject: ScienceSubject;
  functionName: string;
}

const SUBJECT_NAMES: Record<ScienceSubject, { ar: string; en: string }> = {
  chemistry: { ar: 'الكيمياء', en: 'Chemistry' },
  physics: { ar: 'الفيزياء', en: 'Physics' },
  biology: { ar: 'الأحياء', en: 'Biology' },
  mathematics: { ar: 'الرياضيات', en: 'Mathematics' },
};

const QUICK_TOPICS: Record<ScienceSubject, string[]> = {
  physics: [
    'قوانين نيوتن والحركة',
    'الحث الكهرومغناطيسي وقانون فاراداي',
    'الشغل والطاقة الحركية',
    'الدوائر الكهربائية وقانون أوم',
    'الموجات والضوء',
  ],
  chemistry: [
    'الحموض والقواعد والـ pH',
    'الكيمياء العضوية والهيدروكربونات',
    'سرعة التفاعلات والاتزان الكيميائي',
    'الروابط الكيميائية والجدول الدوري',
    'الخلايا الجلفانية والكيمياء الكهربائية',
  ],
  biology: [
    'الوراثة المندلية والـ DNA',
    'الخلية ونقل المواد عبر الغشاء',
    'الإنزيمات والتنفس الخلوي',
    'الجهاز العصبي والمناعي',
    'التنوع الحيوي والأنظمة البيئية',
  ],
  mathematics: [
    'التفاضل وتطبيقات القيم القصوى',
    'التكامل وحساب المساحات',
    'المصفوفات والمحددات',
    'الهندسة التحليلية والمتجهات',
    'الاحتمالات والإحصاء',
  ],
};

const QuestionBank: React.FC<QuestionBankProps> = ({ subject, functionName }) => {
  const [description, setDescription] = useState('');
  const [topics, setTopics] = useState('');
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<ScienceGeneratedQuestion[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const handleCountChange = (val: string) => {
    const parsed = parseInt(val, 10);
    if (Number.isNaN(parsed)) {
      setQuestionCount(1);
      return;
    }
    setQuestionCount(Math.min(Math.max(parsed, 1), 50));
  };

  const generateQuestions = async () => {
    const safeCount = Number.isFinite(questionCount) ? Math.min(Math.max(questionCount, 1), 50) : 5;
    if (safeCount < 1 || safeCount > 50) {
      toast({
        title: 'خطأ',
        description: 'عدد الأسئلة يجب أن يكون بين 1 و 50',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const result = await generateScienceQuestions({
        subject,
        functionName,
        description,
        topics,
        questionCount: safeCount,
        difficulty,
      });

      if (!result.questions || result.questions.length === 0) {
        throw new Error('لم يتم العثور على أسئلة مولدة');
      }

      setQuestions(result.questions);
      toast({
        title: 'تم إنشاء الأسئلة',
        description: `تم إنشاء ${result.questions.length} سؤالاً بنجاح`,
      });
    } catch (error) {
      console.error('Error generating questions:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء إنشاء الأسئلة، يرجى المحاولة مرة أخرى',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const copyQuestion = async (q: ScienceGeneratedQuestion, index: number) => {
    const text = `السؤال ${index + 1}: ${q.question}\n\nالإجابة: ${q.answer}${q.topic ? `\nالموضوع: ${q.topic}` : ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
      toast({
        title: 'تم النسخ',
        description: 'تم نسخ السؤال والإجابة إلى الحافظة',
      });
    } catch {
      toast({
        title: 'تعذر النسخ',
        description: 'يرجى نسخ النص يدوياً',
        variant: 'destructive',
      });
    }
  };

  const exportQuestions = () => {
    if (questions.length === 0) return;

    let content = `=== بنك الأسئلة - ${SUBJECT_NAMES[subject].ar} ===\n\n`;

    questions.forEach((q, index) => {
      content += `السؤال ${index + 1}:\n`;
      content += `${q.question}\n\n`;
      content += `الإجابة:\n${q.answer}\n\n`;
      if (q.topic) {
        content += `الموضوع: ${q.topic}\n\n`;
      }
      const diffLabel =
        q.difficulty === 'easy' ? 'سهل' : q.difficulty === 'medium' ? 'متوسط' : q.difficulty === 'hard' ? 'صعب' : q.difficulty;
      content += `المستوى: ${diffLabel}\n`;
      content += '-------------------\n\n';
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${subject}-questions-${Date.now()}.txt`;
    link.click();
    URL.revokeObjectURL(url);

    toast({
      title: 'تم التصدير',
      description: 'تم تصدير الأسئلة بنجاح',
    });
  };

  const formatDifficulty = (diff: string) => {
    if (diff === 'easy') return 'سهل';
    if (diff === 'medium') return 'متوسط';
    if (diff === 'hard') return 'صعب';
    return diff;
  };

  return (
    <div className="space-y-6">
      <Card className="bg-card border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <FileQuestion className="h-6 w-6 text-primary" />
            مولد بنك الأسئلة - {SUBJECT_NAMES[subject].ar}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              مواضيع مقترحة سريعة (اضغط للاختيار)
            </label>
            <div className="flex flex-wrap gap-2">
              {QUICK_TOPICS[subject].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setTopics((prev) => (prev.trim() ? `${prev.trim()}، ${preset}` : preset));
                    if (!description.trim()) {
                      setDescription(`أسئلة متنوعة ومفاهيمية وحسابية حول ${preset}`);
                    }
                  }}
                  className="text-xs px-3 py-1.5 rounded-full border border-border bg-accent/40 hover:bg-accent text-foreground transition-colors flex items-center gap-1"
                >
                  <Sparkles className="h-3 w-3 text-primary" />
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              وصف نوع الأسئلة المطلوبة (اختياري)
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={`مثال: أسئلة حول ${SUBJECT_NAMES[subject].ar}، حسابات، نظريات، تعاريف... (اتركه فارغاً للتوليد التلقائي)`}
              className="min-h-[100px] bg-background border-border text-foreground placeholder:text-muted-foreground"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              المواضيع المحددة (اختياري)
            </label>
            <Textarea
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              placeholder={`مثال: ${QUICK_TOPICS[subject].slice(0, 2).join('، ')}...`}
              className="min-h-[80px] bg-background border-border text-foreground placeholder:text-muted-foreground"
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                عدد الأسئلة (1-50)
              </label>
              <Input
                type="number"
                min={1}
                max={50}
                value={questionCount}
                onChange={(e) => handleCountChange(e.target.value)}
                className="bg-background border-border text-foreground"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                مستوى الصعوبة
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full h-10 px-3 py-2 rounded-md bg-background border border-border text-foreground"
                disabled={loading}
              >
                <option value="easy">سهل</option>
                <option value="medium">متوسط</option>
                <option value="hard">صعب</option>
              </select>
            </div>
          </div>

          <Button
            onClick={generateQuestions}
            disabled={loading}
            className="w-full bg-gradient-to-r from-brand-from to-brand-to text-primary-foreground font-medium shadow-sm hover:opacity-95"
          >
            {loading ? (
              <>
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                جاري إنشاء الأسئلة...
              </>
            ) : (
              <>
                <FileQuestion className="ml-2 h-4 w-4" />
                إنشاء الأسئلة
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {questions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold text-foreground">
              الأسئلة المُنشأة ({questions.length})
            </h3>
            <Button
              onClick={exportQuestions}
              variant="outline"
              className="gap-2 border-border text-foreground hover:bg-accent"
            >
              <Download className="h-4 w-4" />
              تصدير الأسئلة
            </Button>
          </div>

          {questions.map((q, index) => (
            <Card key={index} className="bg-card border-border shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-foreground text-lg flex items-center gap-2">
                  <span>السؤال {index + 1}</span>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-accent text-accent-foreground">
                    {formatDifficulty(q.difficulty)}
                  </span>
                </CardTitle>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => copyQuestion(q, index)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {copiedIndex === index ? (
                    <Check className="h-4 w-4 text-success" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3.5 rounded-lg bg-accent/30 border border-border">
                  <p className="font-semibold text-primary mb-1">السؤال:</p>
                  <p className="text-foreground whitespace-pre-wrap">{q.question}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-muted/50 border border-border">
                  <p className="font-semibold text-success mb-1">الإجابة النموذجية:</p>
                  <p className="text-foreground whitespace-pre-wrap">{q.answer}</p>
                </div>
                {q.topic && (
                  <div className="text-xs text-muted-foreground px-1">
                    الموضوع: <span className="font-medium text-foreground">{q.topic}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </motion.div>
      )}
    </div>
  );
};

export default QuestionBank;
