// وحدات BTEC International لتكنولوجيا المعلومات: الأسماء والساعات ورموز المعايير من مواصفات بيرسون
// (المستوى الثاني: Issue 1، المستوى الثالث: Issue 4). بيانات بلا استيرادات، لأن مُولِّد صفحات البحث يقرؤها وقت البناء.
// الشرح العربي لكل وحدة في content/l2.json و content/l3.json، ويُحمَّل عند فتح الوحدة فقط.

export interface BtecUnit {
  /** «l2-5»: level and unit number, used in the page address and in saved progress. */
  id: string;
  level: 2 | 3;
  n: number;
  title: string;
  en: string;
  /** Guided learning hours. */
  glh: number;
  /** The assignment is set by Pearson and marked by the school. */
  set?: boolean;
  codes: string[];
}

const u = (level: 2 | 3, n: number, title: string, en: string, glh: number, codes: string, set = false): BtecUnit =>
  ({ id: `l${level}-${n}`, level, n, title, en, glh, codes: codes.split(' '), ...(set && { set }) });

export const BTEC_UNITS: BtecUnit[] = [
  u(2, 1, 'استخدام تكنولوجيا المعلومات لدعم المعلومات والاتصال في المؤسسات', 'Using IT to Support Information and Communication in Organisations', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 B.D2 C.D3', true),
  u(2, 2, 'نمذجة البيانات والجداول الإلكترونية', 'Data and Spreadsheet Modelling', 60, 'A.P1 B.P2 B.P3 C.P4 A.M1 B.M2 B.M3 C.M4 A.D1 B.D2 C.D3', true),
  u(2, 3, 'إعداد نظام تقني', 'Setting up a Technology System', 60, 'A.P1 B.P2 B.P3 C.P4 A.M1 B.M2 B.M3 C.M4 A.D1 B.D2 C.D3'),
  u(2, 4, 'مقدمة في شبكات الحاسوب', 'Introduction to Computer Networking', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 C.M4 A.D1 B.D2 C.D3'),
  u(2, 5, 'مقدمة في البرمجة', 'Introduction to Programming', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 C.M4 A.D1 BC.D2'),
  u(2, 6, 'مقدمة في الرسوم الرقمية والتحريك', 'Introduction to Digital Graphics and Animation', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 A.M1 B.M2 C.M3 A.D1 B.D2 C.D3'),
  u(2, 7, 'مقدمة في تطوير المواقع', 'Introduction to Website Development', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 B.D2 C.D3'),
  u(2, 8, 'مقدمة في تطوير التطبيقات', 'Introduction to App Development', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 C.M4 A.D1 B.D2 C.D3'),
  u(2, 9, 'مقدمة في تصميم الألعاب', 'Introduction to Games Design', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 B.D2 C.D3'),
  u(2, 10, 'مقدمة في أنظمة قواعد البيانات', 'Introduction to Database Systems', 60, 'A.P1 B.P2 B.P3 C.P4 A.M1 B.M2 B.M3 C.M4 A.D1 B.D2 C.D3'),
  u(3, 1, 'أنظمة تكنولوجيا المعلومات: الاستراتيجية والإدارة والبنية التحتية', 'Information Technology Systems – Strategy, Management and Infrastructure', 120, 'A.P1 A.P2 A.P3 B.P4 B.P5 C.P6 C.P7 C.P8 A.M1 B.M2 C.M3 C.M4 A.D1 BC.D2 BC.D3', true),
  u(3, 2, 'إنشاء أنظمة لإدارة المعلومات', 'Creating Systems to Manage Information', 90, 'A.P1 B.P2 C.P3 C.P4 C.P5 C.P6 C.P7 A.M1 B.M2 C.M3 C.M4 C.M5 C.M6 A.D1 B.D2 C.D3'),
  u(3, 3, 'استخدام وسائل التواصل الاجتماعي في الأعمال', 'Using Social Media in Business', 90, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 4, 'البرمجة', 'Programming', 90, 'A.P1 A.P2 A.P3 B.P4 B.P5 C.P6 C.P7 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 5, 'نمذجة البيانات', 'Data Modelling', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 C.P7 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 6, 'تطوير المواقع', 'Website Development', 60, 'A.P1 B.P2 B.P3 C.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3', true),
  u(3, 7, 'تطوير تطبيقات الهاتف', 'Mobile Apps Development', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 C.P7 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 8, 'تطوير ألعاب الحاسوب', 'Computer Games Development', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 C.P7 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 9, 'إدارة مشاريع تكنولوجيا المعلومات', 'IT Project Management', 90, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 C.P7 D.P8 D.P9 A.M1 B.M2 C.M3 D.M4 A.D1 BC.D2 BC.D3 D.D4'),
  u(3, 10, 'البيانات الضخمة وتحليلات الأعمال', 'Big Data and Business Analytics', 60, 'A.P1 B.P2 B.P3 C.P4 C.P5 C.P6 A.M1 B.M2 B.M3 C.M4 C.M5 C.M6 A.D1 B.D2 C.D3'),
  u(3, 11, 'الأمن السيبراني وإدارة الحوادث', 'Cyber Security and Incident Management', 120, 'A.P1 A.P2 A.P3 B.P4 B.P5 C.P6 C.P7 D.P8 A.M1 B.M2 C.M3 D.M4 AB.D1 CD.D2', true),
  u(3, 12, 'الدعم الفني وإدارته', 'IT Technical Support and Management', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 B.D2 C.D3'),
  u(3, 13, 'اختبار البرمجيات', 'Software Testing', 60, 'A.P1 B.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 C.M4 A.D1 B.D2 C.D3'),
  u(3, 14, 'تخصيص التطبيقات ودمجها', 'Customising and Integrating Applications', 60, 'A.P1 A.P2 B.P3 C.P4 C.P5 C.P6 C.P7 A.M1 B.M2 C.M3 C.M4 A.D1 B.D2 C.D3'),
  u(3, 15, 'التخزين السحابي وأدوات التعاون', 'Cloud Storage and Collaboration Tools', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 16, 'الرسوم الرقمية ثنائية وثلاثية الأبعاد', 'Digital 2D and 3D Graphics', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 17, 'التحريك الرقمي والمؤثرات', 'Digital Animation and Effects', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 C.P7 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 18, 'إنترنت الأشياء', 'The Internet of Things', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 19, 'ريادة الأعمال في تكنولوجيا المعلومات', 'Enterprise in IT', 60, 'A.P1 A.P2 B.P3 B.P4 B.P5 C.P6 C.P7 A.M1 A.M2 B.M3 C.M4 A.D1 B.D2 C.D3'),
  u(3, 20, 'أدوات نمذجة عمليات الأعمال', 'Business Process Modelling Tools', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2'),
  u(3, 21, 'مقدمة في الذكاء الاصطناعي', 'Introduction to Artificial Intelligence (AI)', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 A.M1 B.M2 C.M3 A.D1 BC.D2'),
  u(3, 22, 'مقدمة في الروبوتات والأتمتة', 'Introduction to Robotics and Automation', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2 BC.D3'),
  u(3, 23, 'الاتجاهات والتقنيات الناشئة', 'Emerging Trends and Technologies', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2'),
  u(3, 24, 'الأسس التقنية لمحترفي الحوسبة', 'Technical Fundamentals for Computing Professionals', 60, 'A.P1 B.P2 B.P3 C.P4 C.P5 A.M1 B.M2 C.M3 A.D1 B.D2 C.D3'),
  u(3, 25, 'التطوير الشامل للويب', 'Full Stack Development', 60, 'A.P1 A.P2 B.P3 B.P4 C.P5 C.P6 A.M1 B.M2 C.M3 A.D1 BC.D2'),
];

export const unitsOf = (level: 2 | 3) => BTEC_UNITS.filter((x) => x.level === level);
export const unitById = (id: string | undefined) => BTEC_UNITS.find((x) => x.id === id);
