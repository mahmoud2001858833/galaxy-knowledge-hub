export const DEMO_MODE_STORAGE_KEY = 'galaxy_admin_demo_mode_v1';

export const DEMO_PREVIEW_METRICS = {
  totalUsers: 10658,
  studentsCount: 9842,
  teachersCount: 648,
  adminsCount: 168,
  puzzlesCount: 1240,
  aiQueriesLabel: '486.4K',
  activeToday: 5140,
} as const;

export const DEMO_WEEKLY_TRAFFIC_DATA = [
  { day: 'السبت', activeUsers: 2840, simRuns: 3920, completedLessons: 2410, aiQueries: 6150 },
  { day: 'الأحد', activeUsers: 4320, simRuns: 5890, completedLessons: 3840, aiQueries: 9420 },
  { day: 'الإثنين', activeUsers: 4890, simRuns: 6740, completedLessons: 4390, aiQueries: 11280 },
  { day: 'الثلاثاء', activeUsers: 4670, simRuns: 6410, completedLessons: 4120, aiQueries: 10640 },
  { day: 'الأربعاء', activeUsers: 5140, simRuns: 7280, completedLessons: 4760, aiQueries: 12450 },
  { day: 'الخميس', activeUsers: 4410, simRuns: 5960, completedLessons: 3920, aiQueries: 9780 },
  { day: 'الجمعة', activeUsers: 2690, simRuns: 3580, completedLessons: 2190, aiQueries: 5890 },
];

export const DEMO_MONTHLY_TRAFFIC_DATA = [
  { day: 'الأسبوع 1', activeUsers: 6420, simRuns: 18400, completedLessons: 12900, aiQueries: 31200 },
  { day: 'الأسبوع 2', activeUsers: 7850, simRuns: 23600, completedLessons: 16400, aiQueries: 42800 },
  { day: 'الأسبوع 3', activeUsers: 9120, simRuns: 29100, completedLessons: 20800, aiQueries: 54600 },
  { day: 'الأسبوع 4', activeUsers: 10658, simRuns: 34850, completedLessons: 25400, aiQueries: 68900 },
];

export const DEMO_SUBJECT_PERFORMANCE_DATA = [
  { subject: 'الفيزياء الحديثة', mastery: 91, classAvg: 85, students: 2140, fill: '#06b6d4' },
  { subject: 'الكيمياء العامة', mastery: 88, classAvg: 82, students: 1890, fill: '#3b82f6' },
  { subject: 'العلوم الحياتية', mastery: 93, classAvg: 88, students: 1960, fill: '#10b981' },
  { subject: 'الرياضيات المتقدمة', mastery: 86, classAvg: 80, students: 2210, fill: '#8b5cf6' },
  { subject: 'الروبوتات والذكاء', mastery: 95, classAvg: 91, students: 980, fill: '#f59e0b' },
  { subject: 'مسار BTEC التقني', mastery: 89, classAvg: 84, students: 842, fill: '#ec4899' },
  { subject: 'التربية الخاصة والدمج', mastery: 92, classAvg: 89, students: 636, fill: '#14b8a6' },
];
