import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { NUCLEAR_QUIZ, type NuclearQuizQuestion } from '@/data/nuclear-data';
import { CheckCircle2, XCircle, RotateCcw, Sparkles, Flame } from 'lucide-react';
import { toast } from 'sonner';
import { labSound } from '@/utils/labAudio';

const QUESTIONS_PER_ROUND = 5;

const CATEGORY_LABELS: Record<NuclearQuizQuestion['category'], string> = {
  fission: 'الانشطار النووي',
  fusion: 'الاندماج والبلازما',
  reactor: 'هندسة المفاعلات',
  energy: 'طاقة الربط و E=mc²',
};

const shuffleArray = <T,>(items: T[]): T[] => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const pickRound = (
  pool: NuclearQuizQuestion[],
  seenIds: number[],
  lastRoundIds: number[]
) => {
  const count = Math.min(QUESTIONS_PER_ROUND, pool.length);
  const unseen = pool.filter((q) => !seenIds.includes(q.id));
  if (unseen.length >= count) {
    const picked = shuffleArray(unseen).slice(0, count);
    return {
      questions: picked,
      nextSeenIds: [...seenIds, ...picked.map((q) => q.id)],
    };
  }
  const remainder = shuffleArray(
    pool.filter((q) => !unseen.some((u) => u.id === q.id) && !lastRoundIds.includes(q.id))
  );
  const picked = [...shuffleArray(unseen), ...remainder].slice(0, count);
  return {
    questions: picked,
    nextSeenIds: picked.map((q) => q.id),
  };
};

export const NuclearQuiz: React.FC = () => {
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'basic' | 'advanced'>('all');
  const [roundNumber, setRoundNumber] = useState(1);
  const [roundQuestions, setRoundQuestions] = useState<NuclearQuizQuestion[]>(() =>
    NUCLEAR_QUIZ.slice(0, QUESTIONS_PER_ROUND)
  );
  const [seenIds, setSeenIds] = useState<number[]>(() =>
    NUCLEAR_QUIZ.slice(0, QUESTIONS_PER_ROUND).map((q) => q.id)
  );

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [completed, setCompleted] = useState(false);

  const question = roundQuestions[currentQuestion] ?? roundQuestions[0];

  const applyFilter = (nextDiff: 'all' | 'basic' | 'advanced') => {
    setDifficultyFilter(nextDiff);
    const filtered =
      nextDiff === 'all' ? NUCLEAR_QUIZ : NUCLEAR_QUIZ.filter((q) => q.difficulty === nextDiff);
    const picked = shuffleArray(filtered).slice(0, Math.min(QUESTIONS_PER_ROUND, filtered.length));
    setRoundQuestions(picked);
    setSeenIds(picked.map((q) => q.id));
    setRoundNumber(1);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setStreak(0);
    setCompleted(false);
  };

  const handleAnswer = (index: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    setShowExplanation(true);

    if (index === question.correctAnswer) {
      setScore((prev) => prev + 1);
      setStreak((s) => s + 1);
      labSound.playSuccessChime();
    } else {
      setStreak(0);
      labSound.playLaserPulse(220);
    }
  };

  const handleNext = () => {
    if (currentQuestion < roundQuestions.length - 1) {
      setCurrentQuestion((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      setCompleted(true);
    }
  };

  const handleNewRound = () => {
    const filtered =
      difficultyFilter === 'all'
        ? NUCLEAR_QUIZ
        : NUCLEAR_QUIZ.filter((q) => q.difficulty === difficultyFilter);
    const lastIds = roundQuestions.map((q) => q.id);
    const { questions: nextSet, nextSeenIds } = pickRound(filtered, seenIds, lastIds);
    setRoundQuestions(nextSet);
    setSeenIds(nextSeenIds);
    setRoundNumber((r) => r + 1);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setStreak(0);
    setCompleted(false);
    toast.success(`بدأت الجولة ${roundNumber + 1} بأسئلة فيزيائية جديدة!`);
  };

  if (completed) {
    const pct = Math.round((score / roundQuestions.length) * 100);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-6 py-4"
      >
        <div className="text-7xl">{pct >= 80 ? '🏆' : pct >= 60 ? '⚛️' : '📘'}</div>
        <div>
          <h3 className="text-2xl sm:text-3xl font-extrabold mb-1">
            {pct >= 80 ? 'إتقان علمي ممتاز!' : 'جولة تدريبية جيدة!'}
          </h3>
          <p className="text-sm text-slate-400">أتممت الجولة {roundNumber} من اختبار الفيزياء النووية والمفاعلات</p>
        </div>

        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl px-8 py-5 inline-block">
          <div className="text-4xl font-mono font-extrabold text-amber-600 dark:text-amber-400">
            {score} / {roundQuestions.length}
          </div>
          <div className="text-xs text-slate-400 mt-1">نسبة الدقة العلمية: {pct}%</div>
        </div>

        <div>
          <Button
            onClick={handleNewRound}
            size="lg"
            className="gap-2 font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 text-white"
          >
            <RotateCcw className="w-4 h-4" />
            جولة جديدة بأسئلة مختلفة
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Difficulty Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `شامل (${NUCLEAR_QUIZ.length})` },
              { id: 'basic', label: 'أساسي وتوجيهي' },
              { id: 'advanced', label: 'متقدم — هندسة مفاعلات' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => applyFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                difficultyFilter === f.id
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 font-bold text-amber-600 dark:text-amber-300">
              <Flame className="w-3.5 h-3.5" />
              سلسلة صحيحة: {streak}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2.5 py-0.5 font-bold text-purple-600 dark:text-purple-300">
            <Sparkles className="w-3 h-3" />
            الجولة {roundNumber}
          </span>
          <span className="font-mono font-bold text-slate-300">
            النقاط: {score}/{roundQuestions.length}
          </span>
        </div>
      </div>

      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-slate-400">
          <span>
            السؤال {currentQuestion + 1} من {roundQuestions.length}
          </span>
          <span>{CATEGORY_LABELS[question.category]}</span>
        </div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500"
            animate={{ width: `${((currentQuestion + 1) / roundQuestions.length) * 100}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${difficultyFilter}-${roundNumber}-${question.id}`}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          className="space-y-4"
        >
          <Card className="p-5 sm:p-6 bg-slate-950/60 border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge
                variant="outline"
                className={
                  question.difficulty === 'advanced'
                    ? 'border-amber-500/40 text-amber-600 dark:text-amber-300 bg-amber-500/10'
                    : 'border-emerald-500/40 text-emerald-600 dark:text-emerald-300 bg-emerald-500/10'
                }
              >
                {question.difficulty === 'advanced' ? 'مستوى متقدم — هندسة نووية' : 'مستوى أساسي — مفاهيم فيزيائية'}
              </Badge>
              {question.formulaHint && (
                <span
                  dir="ltr"
                  className="text-xs font-mono px-2.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-600 dark:text-cyan-300"
                >
                  {question.formulaHint}
                </span>
              )}
            </div>

            <h3 className="text-lg sm:text-xl font-bold leading-relaxed text-slate-100">{question.question}</h3>

            <div className="space-y-2.5">
              {question.options.map((option, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleAnswer(index)}
                  disabled={selectedAnswer !== null}
                  className={`w-full text-right p-3.5 rounded-xl border-2 transition-all flex items-center justify-between gap-3 ${
                    selectedAnswer === null
                      ? 'border-slate-800 hover:border-emerald-500/50 hover:bg-emerald-500/5'
                      : index === question.correctAnswer
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : selectedAnswer === index
                      ? 'border-rose-500 bg-rose-500/15'
                      : 'border-slate-800 opacity-50'
                  }`}
                >
                  <span className="text-sm font-medium text-slate-100">{option}</span>
                  {selectedAnswer !== null && (
                    <span className="shrink-0">
                      {index === question.correctAnswer ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : selectedAnswer === index ? (
                        <XCircle className="w-5 h-5 text-rose-500" />
                      ) : null}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </Card>

          {showExplanation && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <Card
                className={`p-4 border ${
                  selectedAnswer === question.correctAnswer
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-sky-500/10 border-sky-500/30'
                }`}
              >
                <h4 className="font-bold text-sm mb-1 text-slate-100">
                  {selectedAnswer === question.correctAnswer ? '✅ تفسير علمي — إجابتك صحيحة:' : '💡 التفسير الفيزيائي الدقيق:'}
                </h4>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{question.explanation}</p>
              </Card>

              <div className="flex justify-center">
                <Button
                  onClick={handleNext}
                  size="lg"
                  className="font-bold bg-gradient-to-r from-emerald-600 to-teal-600 text-white"
                >
                  {currentQuestion < roundQuestions.length - 1 ? 'السؤال التالي' : 'عرض النتيجة النهائية'}
                </Button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
