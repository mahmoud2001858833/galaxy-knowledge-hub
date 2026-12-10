import React, { useState, useEffect } from 'react';
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Target, TrendingUp, BookOpen, CheckCircle, Calendar as CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ar } from 'date-fns/locale';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isSameDay } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

interface MonthlyGoal {
  id: string;
  title: string;
  subject: string;
  targetHours: number;
  completedHours: number;
  month: string;
  user_id?: string | null;
}

interface DayEvent {
  date: string;
  count: number;
  totalHours: number;
}

const subjects = [
  { value: "physics", label: "الفيزياء", chartVar: "--chart-1" },
  { value: "chemistry", label: "الكيمياء", chartVar: "--chart-4" },
  { value: "biology", label: "الأحياء", chartVar: "--chart-2" },
  { value: "mathematics", label: "الرياضيات", chartVar: "--chart-5" },
  { value: "other", label: "أخرى", chartVar: "--chart-3" }
];

const LOCAL_STORAGE_KEY = 'monthlyGoals';

const MonthlySchedule = () => {
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [goals, setGoals] = useState<MonthlyGoal[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newGoal, setNewGoal] = useState({
    title: '',
    subject: '',
    targetHours: 10
  });
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [dayEvents, setDayEvents] = useState<Record<string, DayEvent>>({});
  
  const { toast } = useToast();

  // التحقق من حالة تسجيل الدخول
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setIsLoggedIn(true);
        setUserId(session.user.id);
      } else {
        setIsLoggedIn(false);
        setUserId(null);
      }
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setIsLoggedIn(!!session);
      setUserId(session?.user?.id || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // تحميل الأهداف
  useEffect(() => {
    loadGoals();
    loadDayEvents();
  }, [isLoggedIn, userId, currentMonth]);

  const loadGoals = () => {
    const monthKey = format(currentMonth, 'yyyy-MM');
    
    try {
      const savedGoals = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedGoals) {
        const allGoals: MonthlyGoal[] = JSON.parse(savedGoals);
        const monthlyGoals = allGoals.filter(g => g.month === monthKey);
        setGoals(monthlyGoals);
      }
    } catch (error) {
      console.error("خطأ في تحميل الأهداف:", error);
    }
  };

  const loadDayEvents = async () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    
    if (isLoggedIn && userId) {
      try {
        const { data, error } = await supabase
          .from('study_events')
          .select('*')
          .eq('user_id', userId)
          .gte('date', format(monthStart, 'yyyy-MM-dd'))
          .lte('date', format(monthEnd, 'yyyy-MM-dd'));
        
        if (error) throw error;
        
        if (data) {
          const events: Record<string, DayEvent> = {};
          data.forEach(event => {
            if (!events[event.date]) {
              events[event.date] = { date: event.date, count: 0, totalHours: 0 };
            }
            events[event.date].count++;
            // حساب الساعات من وقت البدء والانتهاء
            const start = event.start_time.split(':').map(Number);
            const end = event.end_time.split(':').map(Number);
            const hours = (end[0] + end[1]/60) - (start[0] + start[1]/60);
            events[event.date].totalHours += hours > 0 ? hours : 0;
          });
          setDayEvents(events);
        }
      } catch (error) {
        console.error("خطأ في تحميل أحداث الشهر:", error);
      }
    } else {
      // تحميل من التخزين المحلي
      try {
        const savedEvents = localStorage.getItem('studyEvents');
        if (savedEvents) {
          const allEvents = JSON.parse(savedEvents);
          const events: Record<string, DayEvent> = {};
          
          allEvents.forEach((event: { date: string; startTime: string; endTime: string }) => {
            const eventDate = format(new Date(event.date), 'yyyy-MM-dd');
            if (eventDate >= format(monthStart, 'yyyy-MM-dd') && eventDate <= format(monthEnd, 'yyyy-MM-dd')) {
              if (!events[eventDate]) {
                events[eventDate] = { date: eventDate, count: 0, totalHours: 0 };
              }
              events[eventDate].count++;
              const start = event.startTime.split(':').map(Number);
              const end = event.endTime.split(':').map(Number);
              const hours = (end[0] + end[1]/60) - (start[0] + start[1]/60);
              events[eventDate].totalHours += hours > 0 ? hours : 0;
            }
          });
          setDayEvents(events);
        }
      } catch (error) {
        console.error("خطأ في تحميل أحداث الشهر من التخزين المحلي:", error);
      }
    }
  };

  const handleAddGoal = () => {
    if (!newGoal.title || !newGoal.subject) {
      toast({
        title: "معلومات ناقصة",
        description: "يرجى إدخال جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    const monthKey = format(currentMonth, 'yyyy-MM');
    const goal: MonthlyGoal = {
      id: `${Date.now()}`,
      title: newGoal.title,
      subject: newGoal.subject,
      targetHours: newGoal.targetHours,
      completedHours: 0,
      month: monthKey,
      user_id: userId
    };

    const savedGoals = localStorage.getItem(LOCAL_STORAGE_KEY);
    const allGoals = savedGoals ? JSON.parse(savedGoals) : [];
    allGoals.push(goal);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(allGoals));

    setGoals([...goals, goal]);
    setNewGoal({ title: '', subject: '', targetHours: 10 });
    setIsDialogOpen(false);

    toast({
      title: "تمت الإضافة بنجاح",
      description: "تمت إضافة الهدف الشهري",
    });
  };

  const updateGoalProgress = (goalId: string, hours: number) => {
    const updatedGoals = goals.map(g => 
      g.id === goalId ? { ...g, completedHours: Math.min(g.completedHours + hours, g.targetHours) } : g
    );
    setGoals(updatedGoals);

    const savedGoals = localStorage.getItem(LOCAL_STORAGE_KEY);
    const allGoals = savedGoals ? JSON.parse(savedGoals) : [];
    const newAllGoals = allGoals.map((g: MonthlyGoal) => 
      g.id === goalId ? { ...g, completedHours: Math.min(g.completedHours + hours, g.targetHours) } : g
    );
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newAllGoals));
  };

  const deleteGoal = (goalId: string) => {
    const updatedGoals = goals.filter(g => g.id !== goalId);
    setGoals(updatedGoals);

    const savedGoals = localStorage.getItem(LOCAL_STORAGE_KEY);
    const allGoals = savedGoals ? JSON.parse(savedGoals) : [];
    const newAllGoals = allGoals.filter((g: MonthlyGoal) => g.id !== goalId);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newAllGoals));

    toast({
      title: "تم الحذف",
      description: "تم حذف الهدف بنجاح",
    });
  };

  const getSubjectInfo = (value: string) => {
    return subjects.find(s => s.value === value) || subjects[4];
  };

  const totalStudyHours = Object.values(dayEvents).reduce((sum, day) => sum + day.totalHours, 0);
  const totalEvents = Object.values(dayEvents).reduce((sum, day) => sum + day.count, 0);
  const daysWithStudy = Object.keys(dayEvents).length;

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth)
  });

  return (
    <div className="space-y-6">
      {/* إحصائيات الشهر */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardContent className="pt-5 text-center">
              <div
                className="h-11 w-11 rounded-2xl mx-auto mb-2.5 flex items-center justify-center"
                style={{
                  backgroundColor: 'hsl(var(--chart-1) / 0.14)',
                  color: 'hsl(var(--chart-1))',
                }}
              >
                <TrendingUp className="h-5 w-5" />
              </div>
              <div className="text-2xl font-bold text-foreground">{totalStudyHours.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">ساعات الدراسة</div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardContent className="pt-5 text-center">
              <div
                className="h-11 w-11 rounded-2xl mx-auto mb-2.5 flex items-center justify-center"
                style={{
                  backgroundColor: 'hsl(var(--chart-2) / 0.14)',
                  color: 'hsl(var(--chart-2))',
                }}
              >
                <CalendarIcon className="h-5 w-5" />
              </div>
              <div className="text-2xl font-bold text-foreground">{daysWithStudy}</div>
              <div className="text-sm text-muted-foreground">أيام الدراسة</div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardContent className="pt-5 text-center">
              <div
                className="h-11 w-11 rounded-2xl mx-auto mb-2.5 flex items-center justify-center"
                style={{
                  backgroundColor: 'hsl(var(--chart-4) / 0.14)',
                  color: 'hsl(var(--chart-4))',
                }}
              >
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="text-2xl font-bold text-foreground">{totalEvents}</div>
              <div className="text-sm text-muted-foreground">جلسات الدراسة</div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="rounded-3xl border border-border bg-card shadow-sm">
            <CardContent className="pt-5 text-center">
              <div
                className="h-11 w-11 rounded-2xl mx-auto mb-2.5 flex items-center justify-center"
                style={{
                  backgroundColor: 'hsl(var(--chart-3) / 0.16)',
                  color: 'hsl(var(--chart-3))',
                }}
              >
                <Target className="h-5 w-5" />
              </div>
              <div className="text-2xl font-bold text-foreground">{goals.length}</div>
              <div className="text-sm text-muted-foreground">أهداف الشهر</div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* التقويم الشهري */}
        <Card className="lg:col-span-2 rounded-3xl border border-border bg-card shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">
                {format(currentMonth, 'MMMM yyyy', { locale: ar })}
              </h3>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))}
                  className="border-border hover:bg-secondary"
                >
                  السابق
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMonth(new Date())}
                  className="border-border hover:bg-secondary"
                >
                  اليوم
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))}
                  className="border-border hover:bg-secondary"
                >
                  التالي
                </Button>
              </div>
            </div>

            {/* شبكة الأيام */}
            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(day => (
                <div key={day} className="text-xs font-medium text-muted-foreground py-2">{day}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {/* إضافة خلايا فارغة لبداية الشهر */}
              {Array.from({ length: startOfMonth(currentMonth).getDay() }).map((_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}
              
              {days.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayEvent = dayEvents[dateStr];
                const hasEvents = !!dayEvent;
                
                return (
                  <motion.div
                    key={dateStr}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className={`aspect-square p-1 rounded-xl transition-all cursor-pointer
                      ${isToday(day) ? 'bg-primary/15 ring-2 ring-primary' : 'bg-secondary/40 hover:bg-secondary'}
                      ${hasEvents ? 'border-2 border-primary/50' : 'border border-border'}
                    `}
                  >
                    <div className="text-xs text-center font-medium text-foreground">{format(day, 'd')}</div>
                    {hasEvents && (
                      <div className="mt-1 space-y-0.5">
                        <div className="text-[10px] text-primary font-medium text-center">{dayEvent.count} جلسة</div>
                        <div className="h-1 bg-secondary rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-l from-brand-from to-brand-to" 
                            style={{ width: `${Math.min(dayEvent.totalHours / 8 * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* الأهداف الشهرية */}
        <Card className="rounded-3xl border border-border bg-card shadow-sm">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground">أهداف الشهر</h3>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-card border-border text-foreground" dir="rtl">
                  <DialogHeader>
                    <DialogTitle>إضافة هدف شهري</DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                      حدد هدفك الدراسي لهذا الشهر
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="goalTitle">عنوان الهدف</Label>
                      <Input
                        id="goalTitle"
                        value={newGoal.title}
                        onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                        placeholder="مثال: إنهاء فصل الديناميكا"
                        className="bg-background border-border"
                      />
                    </div>
                    
                    <div className="grid gap-2">
                      <Label htmlFor="goalSubject">المادة</Label>
                      <Select 
                        value={newGoal.subject} 
                        onValueChange={(value) => setNewGoal({ ...newGoal, subject: value })}
                      >
                        <SelectTrigger className="bg-background border-border">
                          <SelectValue placeholder="اختر المادة" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-border">
                          {subjects.map((subject) => (
                            <SelectItem key={subject.value} value={subject.value}>
                              {subject.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid gap-2">
                      <Label htmlFor="targetHours">عدد الساعات المستهدفة</Label>
                      <Input
                        id="targetHours"
                        type="number"
                        value={newGoal.targetHours}
                        onChange={(e) => setNewGoal({ ...newGoal, targetHours: parseInt(e.target.value) || 0 })}
                        className="bg-background border-border"
                        min={1}
                        max={100}
                      />
                    </div>
                  </div>
                  
                  <DialogFooter>
                    <Button 
                      variant="outline" 
                      onClick={() => setIsDialogOpen(false)}
                      className="border-border"
                    >
                      إلغاء
                    </Button>
                    <Button 
                      onClick={handleAddGoal}
                      className="bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      إضافة الهدف
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-4 max-h-[400px] overflow-y-auto">
              <AnimatePresence>
                {goals.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-8 text-muted-foreground"
                  >
                    <Target className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>لا توجد أهداف لهذا الشهر</p>
                    <p className="text-sm">أضف هدفاً جديداً للبدء</p>
                  </motion.div>
                ) : (
                  goals.map((goal, index) => {
                    const subjectInfo = getSubjectInfo(goal.subject);
                    const progress = (goal.completedHours / goal.targetHours) * 100;
                    
                    return (
                      <motion.div
                        key={goal.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.1 }}
                        className="p-3 rounded-2xl bg-secondary/40 border border-border hover:bg-secondary/70 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge
                                variant="secondary"
                                className="text-xs border font-semibold"
                                style={{
                                  backgroundColor: `hsl(var(${subjectInfo.chartVar}) / 0.14)`,
                                  color: `hsl(var(${subjectInfo.chartVar}))`,
                                  borderColor: `hsl(var(${subjectInfo.chartVar}) / 0.3)`,
                                }}
                              >
                                {subjectInfo.label}
                              </Badge>
                              {progress >= 100 && (
                                <CheckCircle className="h-4 w-4 text-success" />
                              )}
                            </div>
                            <h4 className="font-medium text-sm text-foreground">{goal.title}</h4>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteGoal(goal.id)}
                            className="h-6 w-6 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            ×
                          </Button>
                        </div>
                        
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>{goal.completedHours} / {goal.targetHours} ساعة</span>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <Progress value={progress} className="h-2" />
                        </div>
                        
                        {progress < 100 && (
                          <div className="mt-2 flex gap-1">
                            {[0.5, 1, 2].map(hours => (
                              <Button
                                key={hours}
                                variant="outline"
                                size="sm"
                                onClick={() => updateGoalProgress(goal.id, hours)}
                                className="text-xs h-6 px-2 border-border hover:bg-secondary"
                              >
                                +{hours}س
                              </Button>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>

            {/* رسالة للمستخدمين غير المسجلين */}
            {!isLoggedIn && (
              <div className="mt-4 p-3 bg-warning/10 rounded-2xl border border-warning/30">
                <p className="text-sm text-foreground">
                  لحفظ بياناتك بشكل دائم،{' '}
                  <Link to="/auth" className="text-warning font-semibold underline">سجل الدخول</Link>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MonthlySchedule;
