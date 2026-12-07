import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Timer, CheckCircle, Play, RotateCcw, Award, Flame, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import confetti from 'canvas-confetti';
import { labSound } from '@/utils/labAudio';

export interface ChallengeDef {
  // NOTE: 'Challenge' alias exported below for legacy pages
  [key: string]: unknown;
  id: string;
  title: string;
  description: string;
  targetDescription?: string;
  durationSeconds?: number;
  checkSuccess?: () => boolean; // return true if currently meeting criteria
  requiredHoldSeconds?: number; // how many consecutive seconds criteria must be met
  points?: number;
  targetMetric?: string;
}

export type Challenge = ChallengeDef;

interface LabChallengeEngineProps {
  challenges: ChallengeDef[];
  onCompleteChallenge?: (challengeId: string, score: number) => void;
  onChallengeComplete?: (challenge: ChallengeDef) => void;
  currentParams?: Record<string, unknown>;
  currentMetrics?: Record<string, string | number | boolean>;
  className?: string;
}

const DEFAULT_DURATION_SECONDS = 60;
const DEFAULT_HOLD_SECONDS = 3;

const resolveDuration = (duration?: number): number =>
  typeof duration === 'number' && Number.isFinite(duration) && duration > 0
    ? Math.floor(duration)
    : DEFAULT_DURATION_SECONDS;

const resolveHoldSeconds = (hold?: number): number =>
  typeof hold === 'number' && Number.isFinite(hold) && hold > 0
    ? hold
    : DEFAULT_HOLD_SECONDS;

const formatCountdown = (seconds: number): string => {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const LabChallengeEngine: React.FC<LabChallengeEngineProps> = ({
  challenges,
  onCompleteChallenge,
  onChallengeComplete,
  className = ""
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const safeSelectedIdx = challenges.length > 0 ? Math.min(selectedIdx, challenges.length - 1) : 0;
  const activeChallenge = challenges[safeSelectedIdx] || challenges[0];
  const activeDuration = resolveDuration(activeChallenge?.durationSeconds);
  const requiredHold = resolveHoldSeconds(activeChallenge?.requiredHoldSeconds);

  const [isRunning, setIsRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(() => resolveDuration(challenges[0]?.durationSeconds));
  const [holdProgress, setHoldProgress] = useState(0); // 0 to 100
  const [isSuccess, setIsSuccess] = useState(false);
  const [score, setScore] = useState(0);

  const holdCounterRef = useRef(0);
  const timeLeftRef = useRef(timeLeft);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  // Sync timer when active challenge changes while idle
  useEffect(() => {
    if (!isRunning && !isSuccess) {
      const next = resolveDuration(activeChallenge?.durationSeconds);
      setTimeLeft(next);
      timeLeftRef.current = next;
    }
  }, [activeChallenge?.id, activeChallenge?.durationSeconds, isRunning, isSuccess]);

  // Timer loop
  useEffect(() => {
    if (!isRunning || isSuccess) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        const current = Number.isFinite(prev) ? prev : activeDuration;
        if (current <= 1) {
          setIsRunning(false);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, isSuccess, activeDuration]);

  // Success check loop (runs every 100ms)
  useEffect(() => {
    if (!isRunning || isSuccess || !activeChallenge) return;

    const checkInterval = setInterval(() => {
      const meetsCriteria = activeChallenge.checkSuccess ? Boolean(activeChallenge.checkSuccess()) : false;
      if (meetsCriteria) {
        holdCounterRef.current += 0.1;
        const progress = Math.min(100, (holdCounterRef.current / requiredHold) * 100);
        setHoldProgress(Number.isFinite(progress) ? progress : 0);

        if (holdCounterRef.current >= requiredHold) {
          setIsSuccess(true);
          setIsRunning(false);
          const remaining = Number.isFinite(timeLeftRef.current) ? Math.max(0, timeLeftRef.current) : 0;
          const basePoints =
            typeof activeChallenge.points === 'number' && Number.isFinite(activeChallenge.points)
              ? activeChallenge.points
              : 500;
          const finalScore = Math.round(remaining * 10 + basePoints);
          setScore(finalScore);
          labSound.playBeepSuccess();
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 }
          });
          onCompleteChallenge?.(activeChallenge.id, finalScore);
          onChallengeComplete?.(activeChallenge);
        }
      } else {
        holdCounterRef.current = Math.max(0, holdCounterRef.current - 0.2);
        const progress = (holdCounterRef.current / requiredHold) * 100;
        setHoldProgress(Number.isFinite(progress) ? progress : 0);
      }
    }, 100);

    return () => clearInterval(checkInterval);
  }, [isRunning, isSuccess, activeChallenge, requiredHold, onCompleteChallenge, onChallengeComplete]);

  if (!activeChallenge) {
    return null;
  }

  const handleStart = () => {
    const duration = resolveDuration(activeChallenge.durationSeconds);
    setTimeLeft(duration);
    timeLeftRef.current = duration;
    setIsRunning(true);
    setIsSuccess(false);
    holdCounterRef.current = 0;
    setHoldProgress(0);
    setScore(0);
  };

  const handleReset = (nextDuration?: unknown) => {
    const duration =
      typeof nextDuration === 'number' && Number.isFinite(nextDuration) && nextDuration > 0
        ? Math.floor(nextDuration)
        : resolveDuration(activeChallenge.durationSeconds);
    setIsRunning(false);
    setIsSuccess(false);
    setTimeLeft(duration);
    timeLeftRef.current = duration;
    holdCounterRef.current = 0;
    setHoldProgress(0);
    setScore(0);
  };

  return (
    <div dir="rtl" className={`p-4 rounded-2xl bg-card border border-border shadow-sm text-foreground ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-warning/15 text-warning border border-warning/30">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-foreground block">وضع التحديات المعملية ضد الوقت</span>
            <span className="text-[10px] text-warning font-medium">وضع التحدي المعملي</span>
          </div>
        </div>

        {isRunning && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-destructive/15 border border-destructive/30 text-destructive text-xs font-mono font-black animate-pulse">
            <Timer className="w-3.5 h-3.5" />
            <span>{formatCountdown(timeLeft)}</span>
          </div>
        )}
      </div>

      {/* Challenge Selector */}
      {challenges.length > 1 && !isRunning && (
        <div className="flex gap-1.5 my-3 overflow-x-auto pb-1">
          {challenges.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                handleReset(resolveDuration(c.durationSeconds));
              }}
              className={`px-3 py-1 rounded-xl text-[11px] font-semibold transition-colors shrink-0 border ${
                safeSelectedIdx === idx
                  ? 'bg-primary text-primary-foreground border-primary font-bold'
                  : 'bg-muted/60 text-muted-foreground border-border hover:bg-muted hover:text-foreground'
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>
      )}

      {/* Mission details */}
      <div className="my-3 p-3 rounded-xl bg-muted/40 border border-border space-y-2">
        <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-warning" />
          {activeChallenge.title}
        </h4>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {activeChallenge.description}
        </p>
        {activeChallenge.targetDescription && (
          <div className="p-2.5 rounded-lg bg-warning/10 border border-warning/30 text-[11px] text-foreground">
            <span className="font-bold text-warning ml-1">الهدف المطلوب:</span>
            <span>{activeChallenge.targetDescription}</span>
          </div>
        )}
      </div>

      {/* Live Hold Progress Bar when running */}
      {isRunning && (
        <div className="my-3 space-y-1">
          <div className="flex justify-between text-[10px] text-muted-foreground font-semibold">
            <span>تثبيت النتيجة المطلوبة:</span>
            <span className="text-primary font-mono font-bold">{Math.round(holdProgress)}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden border border-border">
            <motion.div
              className="h-full bg-gradient-to-r from-brand-from to-brand-to rounded-full"
              style={{ width: `${Math.min(100, Math.max(0, holdProgress))}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
        </div>
      )}

      {/* Victory Announcement */}
      {isSuccess && (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="my-3 p-3 rounded-xl bg-success/10 border border-success/30 text-center space-y-1.5"
        >
          <div className="inline-flex p-2 rounded-full bg-success/15 text-success border border-success/30 mb-1">
            <Award className="w-6 h-6 animate-bounce" />
          </div>
          <h4 className="text-sm font-extrabold text-success">أحسنت! تم إنجاز التحدي بنجاح مبهر!</h4>
          <p className="text-xs text-foreground">
            النقاط المكتسبة: <span className="font-black text-warning text-sm font-mono">{score}</span> نقطة
          </p>
        </motion.div>
      )}

      {/* Out of Time Message */}
      {!isRunning && !isSuccess && timeLeft === 0 && (
        <div className="my-3 p-2.5 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>انتهى الوقت! حاول مجدداً لتحقيق المعيار المطلوب.</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-1">
        {!isRunning && !isSuccess && (
          <Button
            size="sm"
            onClick={handleStart}
            className="flex-1 bg-gradient-to-r from-brand-from to-brand-to text-white font-bold text-xs rounded-xl shadow-sm"
          >
            <Play className="w-3.5 h-3.5 ml-1.5" />
            <span>ابدأ التحدي الآن ({activeDuration} ثانية)</span>
          </Button>
        )}

        {(isRunning || isSuccess || timeLeft === 0) && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleReset()}
            className="flex-1 border-border text-foreground hover:bg-muted text-xs rounded-xl"
          >
            <RotateCcw className="w-3.5 h-3.5 ml-1.5" />
            <span>إعادة ضبط التحدي</span>
          </Button>
        )}
      </div>
    </div>
  );
};

export default LabChallengeEngine;
