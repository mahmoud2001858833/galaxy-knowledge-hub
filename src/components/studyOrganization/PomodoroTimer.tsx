import React, { useState, useEffect, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { PlayCircle, PauseCircle, RotateCcw, Volume2, Settings } from "lucide-react";
import { usePomodoroAlarm } from '@/hooks/usePomodoroAlarm';

type TimerPhase = 'work' | 'shortBreak' | 'longBreak';

interface TimerSettings {
  work: number;
  shortBreak: number;
  longBreak: number;
  cycles: number;
}

const PomodoroTimer = () => {
  const [settings, setSettings] = useState<TimerSettings>({
    work: 25,
    shortBreak: 5,
    longBreak: 15,
    cycles: 4
  });
  
  const [phase, setPhase] = useState<TimerPhase>('work');
  const [timeLeft, setTimeLeft] = useState(settings.work * 60);
  const [isActive, setIsActive] = useState(false);
  const [cycle, setCycle] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);
  
  const { toast } = useToast();
  const { playLoudAlarm, playShortBeep } = usePomodoroAlarm();

  // تحديث الوقت المتبقي عند تغيير الإعدادات أو المرحلة فقط.
  // (كان يعتمد على isActive أيضاً، فزر الإيقاف المؤقت كان يعيد الوقت للبداية بدل ما يوقفه.)
  useEffect(() => {
    if (phase === 'work') setTimeLeft(settings.work * 60);
    if (phase === 'shortBreak') setTimeLeft(settings.shortBreak * 60);
    if (phase === 'longBreak') setTimeLeft(settings.longBreak * 60);
  }, [settings, phase]);

  // تشغيل المؤقت
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prevTime => prevTime - 1);
      }, 1000);
    } else if (isActive && timeLeft === 0) {
      completePhase();
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft]);

  // تنبيه عند اقتراب انتهاء الوقت
  useEffect(() => {
    if (isActive && timeLeft === 10) {
      playShortBeep();
    }
  }, [timeLeft, isActive, playShortBeep]);

  const completePhase = useCallback(() => {
    // تشغيل صوت التنبيه العالي
    setIsAlarmPlaying(true);
    playLoudAlarm();
    
    setTimeout(() => setIsAlarmPlaying(false), 4000);
    
    // تحديد المرحلة التالية
    if (phase === 'work') {
      setCompletedSessions(prev => prev + 1);
      
      if (cycle % settings.cycles === 0) {
        toast({
          title: "🎉 استراحة طويلة!",
          description: "لقد أكملت الجلسة! خذ استراحة طويلة الآن.",
          variant: "default",
        });
        setPhase('longBreak');
        setTimeLeft(settings.longBreak * 60);
      } else {
        toast({
          title: "☕ استراحة قصيرة!",
          description: "أحسنت! خذ استراحة قصيرة الآن.",
          variant: "default",
        });
        setPhase('shortBreak');
        setTimeLeft(settings.shortBreak * 60);
      }
    } else {
      if (phase === 'longBreak') {
        setCycle(prev => prev + 1);
      }
      
      toast({
        title: "💪 وقت العمل!",
        description: "انتهت فترة الاستراحة. حان وقت العمل!",
        variant: "default",
      });
      setPhase('work');
      setTimeLeft(settings.work * 60);
    }
    
    setIsActive(true);
  }, [phase, cycle, settings, toast, playLoudAlarm]);

  const toggleTimer = () => {
    setIsActive(!isActive);
    if (!isActive) {
      playShortBeep();
    }
  };

  const resetTimer = () => {
    setIsActive(false);
    setPhase('work');
    setTimeLeft(settings.work * 60);
    setCycle(1);
    setCompletedSessions(0);
    setIsAlarmPlaying(false);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getPhaseLabel = (phase: TimerPhase): string => {
    switch (phase) {
      case 'work': return 'وقت العمل';
      case 'shortBreak': return 'استراحة قصيرة';
      case 'longBreak': return 'استراحة طويلة';
    }
  };
  
  const getProgressPercentage = (): number => {
    let totalTime = 0;
    
    switch (phase) {
      case 'work': totalTime = settings.work * 60; break;
      case 'shortBreak': totalTime = settings.shortBreak * 60; break;
      case 'longBreak': totalTime = settings.longBreak * 60; break;
    }
    
    return 100 - Math.round((timeLeft / totalTime) * 100);
  };

  const progressPercentage = getProgressPercentage();
  const ringRadius = 96;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (progressPercentage / 100);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* مؤقت بومودورو */}
        <Card className={`rounded-3xl border border-border bg-card shadow-sm transition-all duration-300 ${isAlarmPlaying ? 'animate-pulse ring-4 ring-destructive' : ''}`}>
          <CardContent className="pt-6 flex flex-col items-center justify-center space-y-6">
            {/* حالة المؤقت */}
            <motion.div 
              className="text-center"
              animate={isAlarmPlaying ? { scale: [1, 1.1, 1] } : {}}
              transition={{ repeat: isAlarmPlaying ? Infinity : 0, duration: 0.5 }}
            >
              <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-semibold border
                ${phase === 'work' ? 'bg-success/15 text-success border-success/30' : 
                 phase === 'shortBreak' ? 'bg-primary/15 text-primary border-primary/30' : 
                 'bg-accent text-accent-foreground border-gold/30'}`}
              >
                {isAlarmPlaying && <Volume2 className="h-4 w-4 animate-bounce" />}
                {getPhaseLabel(phase)} - دورة {cycle}/{settings.cycles}
              </span>
            </motion.div>
            
            {/* عرض الوقت */}
            <div className="flex flex-col items-center gap-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${phase}-${cycle}`}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ 
                    scale: isAlarmPlaying ? [1, 1.05, 1] : 1, 
                    opacity: 1,
                    rotate: isAlarmPlaying ? [0, -2, 2, 0] : 0
                  }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  transition={{ 
                    duration: isAlarmPlaying ? 0.3 : 0.4,
                    repeat: isAlarmPlaying ? Infinity : 0
                  }}
                  className="relative w-56 h-56 flex items-center justify-center"
                >
                  <svg className="w-full h-full -rotate-90 drop-shadow-sm" viewBox="0 0 220 220" aria-hidden="true">
                    <defs>
                      <linearGradient id="pomodoro-brand-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="hsl(var(--brand-from))" />
                        <stop offset="100%" stopColor="hsl(var(--brand-to))" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="110"
                      cy="110"
                      r={ringRadius}
                      fill="hsl(var(--background))"
                      stroke="hsl(var(--border))"
                      strokeWidth="10"
                    />
                    <circle
                      cx="110"
                      cy="110"
                      r={ringRadius}
                      fill="none"
                      stroke={isAlarmPlaying ? 'hsl(var(--destructive))' : 'url(#pomodoro-brand-gradient)'}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-[stroke-dashoffset] duration-500 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.div 
                      className={`text-5xl font-bold tabular-nums ${isAlarmPlaying ? 'text-destructive' : 'text-foreground'}`}
                      animate={isAlarmPlaying ? { 
                        scale: [1, 1.1, 1]
                      } : {}}
                      transition={{ repeat: isAlarmPlaying ? Infinity : 0, duration: 0.5 }}
                    >
                      {formatTime(timeLeft)}
                    </motion.div>
                  </div>
                </motion.div>
              </AnimatePresence>
              
              <Progress 
                value={progressPercentage} 
                className="w-56 h-2.5 rounded-full bg-secondary"
              />
            </div>
            
            {/* أزرار التحكم */}
            <div className="flex items-center space-x-4 rtl:space-x-reverse mt-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={resetTimer}
                className="text-muted-foreground hover:text-foreground hover:bg-secondary h-12 w-12 rounded-full"
              >
                <RotateCcw className="h-6 w-6" />
              </Button>
              
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={toggleTimer}
                  className={`w-16 h-16 rounded-full transition-all duration-300
                    ${isActive 
                      ? 'bg-destructive/15 hover:bg-destructive/25 text-destructive border-destructive/40 shadow-sm' 
                      : 'bg-primary text-primary-foreground hover:bg-primary/90 border-primary shadow-sm'}`}
                >
                  {isActive ? (
                    <PauseCircle className="h-10 w-10" />
                  ) : (
                    <PlayCircle className="h-10 w-10" />
                  )}
                </Button>
              </motion.div>
              
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSettings(!showSettings)}
                className={`text-muted-foreground hover:text-foreground hover:bg-secondary h-12 w-12 rounded-full ${showSettings ? 'bg-secondary text-foreground' : ''}`}
              >
                <Settings className="h-6 w-6" />
              </Button>
            </div>
            
            {/* الإحصائيات */}
            <div className="flex justify-center gap-6 text-center pt-2">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-secondary/60 rounded-2xl px-5 py-3 border border-border"
              >
                <div className="text-2xl font-bold text-primary">{completedSessions}</div>
                <div className="text-sm font-medium text-muted-foreground">جلسات مكتملة</div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-secondary/60 rounded-2xl px-5 py-3 border border-border"
              >
                <div className="text-2xl font-bold text-primary">
                  {Math.round(completedSessions * settings.work / 60 * 10) / 10}
                </div>
                <div className="text-sm font-medium text-muted-foreground">ساعات العمل</div>
              </motion.div>
            </div>
          </CardContent>
        </Card>
        
        {/* الإعدادات أو المعلومات */}
        <Card className="rounded-3xl border border-border bg-card shadow-sm">
          <CardContent className="pt-6">
            <AnimatePresence mode="wait">
              {showSettings ? (
                <motion.div
                  key="settings"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-foreground">
                    <Settings className="h-5 w-5 text-primary" />
                    إعدادات المؤقت
                  </h3>
                  
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <div className="text-sm text-muted-foreground">{settings.work} دقيقة</div>
                        <Label htmlFor="work" className="text-foreground font-medium">وقت العمل</Label>
                      </div>
                      <Slider
                        id="work"
                        min={5}
                        max={60}
                        step={5}
                        value={[settings.work]}
                        onValueChange={(value) => setSettings({ ...settings, work: value[0] })}
                        dir="ltr"
                      />
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <div className="text-sm text-muted-foreground">{settings.shortBreak} دقائق</div>
                        <Label htmlFor="shortBreak" className="text-foreground font-medium">استراحة قصيرة</Label>
                      </div>
                      <Slider
                        id="shortBreak"
                        min={1}
                        max={15}
                        step={1}
                        value={[settings.shortBreak]}
                        onValueChange={(value) => setSettings({ ...settings, shortBreak: value[0] })}
                        dir="ltr"
                      />
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <div className="text-sm text-muted-foreground">{settings.longBreak} دقيقة</div>
                        <Label htmlFor="longBreak" className="text-foreground font-medium">استراحة طويلة</Label>
                      </div>
                      <Slider
                        id="longBreak"
                        min={5}
                        max={30}
                        step={5}
                        value={[settings.longBreak]}
                        onValueChange={(value) => setSettings({ ...settings, longBreak: value[0] })}
                        dir="ltr"
                      />
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <div className="text-sm text-muted-foreground">{settings.cycles} دورات</div>
                        <Label htmlFor="cycles" className="text-foreground font-medium">عدد الدورات</Label>
                      </div>
                      <Slider
                        id="cycles"
                        min={1}
                        max={10}
                        step={1}
                        value={[settings.cycles]}
                        onValueChange={(value) => setSettings({ ...settings, cycles: value[0] })}
                        dir="ltr"
                      />
                    </div>
                  </div>

                  {/* زر اختبار الصوت */}
                  <Button
                    variant="outline"
                    onClick={() => playLoudAlarm()}
                    className="w-full border-warning/40 text-warning hover:bg-warning/10"
                  >
                    <Volume2 className="h-4 w-4 ml-2" />
                    اختبار صوت التنبيه
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="info"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <h3 className="text-lg font-bold text-foreground mb-4">تقنية بومودورو</h3>
                  
                  <ul className="space-y-4 text-foreground">
                    <li className="flex items-start space-x-3 rtl:space-x-reverse">
                      <span className="bg-success/15 text-success p-1 rounded-full mt-1 flex-shrink-0">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </span>
                      <span>اعمل لمدة <strong className="text-success">{settings.work} دقيقة</strong> بتركيز كامل.</span>
                    </li>
                    
                    <li className="flex items-start space-x-3 rtl:space-x-reverse">
                      <span className="bg-primary/15 text-primary p-1 rounded-full mt-1 flex-shrink-0">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </span>
                      <span>خذ استراحة قصيرة لمدة <strong className="text-primary">{settings.shortBreak} دقائق</strong>.</span>
                    </li>
                    
                    <li className="flex items-start space-x-3 rtl:space-x-reverse">
                      <span className="bg-accent text-accent-foreground p-1 rounded-full mt-1 flex-shrink-0">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </span>
                      <span>كرر العمل والراحة <strong className="text-warning">{settings.cycles} مرات</strong>.</span>
                    </li>
                    
                    <li className="flex items-start space-x-3 rtl:space-x-reverse">
                      <span className="bg-primary/15 text-primary p-1 rounded-full mt-1 flex-shrink-0">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </span>
                      <span>بعد {settings.cycles} دورات، خذ استراحة طويلة لمدة <strong className="text-primary">{settings.longBreak} دقيقة</strong>.</span>
                    </li>
                  </ul>
                  
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-6 p-4 bg-warning/10 rounded-2xl border border-warning/30"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-warning/20 p-2 rounded-full">
                        <Volume2 className="h-6 w-6 text-warning" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">صوت تنبيه عالي</p>
                        <p className="text-sm text-muted-foreground">
                          سيصدر صوت تنبيه عالي وواضح عند انتهاء كل مرحلة
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PomodoroTimer;
