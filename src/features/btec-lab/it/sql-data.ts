/**
 * Pure SQL lab dataset, schema metadata, 26 progressive challenges, query runner script builder,
 * result comparator, clause detector, SQL tokenizer, and Arabic SQLite error explainer.
 * NO React, NO @/ imports.
 */

export interface SqlColumnMeta {
  name: string;
  type: string;
  key: 'PK' | 'FK' | null;
  ref?: string;
  meaning: string;
}

export interface SqlTableMeta {
  name: string;
  arabicName: string;
  description: string;
  columns: SqlColumnMeta[];
}

export interface SqlChallenge {
  id: string;
  level: 1 | 2 | 3 | 4;
  title: string;
  prompt: string;
  hint: string;
  solution: string;
  ordered: boolean;
  /** Optional SELECT statement appended after INSERT/UPDATE/DELETE to verify the database state. */
  verify?: string;
}

export interface SqlQueryResult {
  columns: string[];
  rows: (string | number | null)[][];
  changed: number;
  error: string | null;
  truncated: boolean;
}

export type SqlClauseId = 'FROM' | 'WHERE' | 'GROUP BY' | 'HAVING' | 'SELECT' | 'ORDER BY' | 'LIMIT';

export const SQL_CLAUSE_ORDER: { id: SqlClauseId; arabic: string }[] = [
  { id: 'FROM', arabic: 'تحديد الجداول والربط' },
  { id: 'WHERE', arabic: 'تصفية الصفوف' },
  { id: 'GROUP BY', arabic: 'تجميع الصفوف' },
  { id: 'HAVING', arabic: 'تصفية المجموعات' },
  { id: 'SELECT', arabic: 'اختيار الأعمدة والحساب' },
  { id: 'ORDER BY', arabic: 'ترتيب النتائج' },
  { id: 'LIMIT', arabic: 'حصر عدد الصفوف' },
];

export const SCHEMA: SqlTableMeta[] = [
  {
    name: 'categories',
    arabicName: 'الفئات',
    description: 'تصنيفات منتجات متجر المدرسة وموقع كل فئة في الممر.',
    columns: [
      { name: 'category_id', type: 'INTEGER', key: 'PK', meaning: 'رقم الفئة' },
      { name: 'name', type: 'TEXT', key: null, meaning: 'اسم الفئة' },
      { name: 'aisle', type: 'TEXT', key: null, meaning: 'رمز الممر في المتجر' },
    ],
  },
  {
    name: 'customers',
    arabicName: 'العملاء',
    description: 'بيانات الطلبة والمعلمين المسجلين في متجر المدرسة.',
    columns: [
      { name: 'customer_id', type: 'INTEGER', key: 'PK', meaning: 'رقم العميل' },
      { name: 'full_name', type: 'TEXT', key: null, meaning: 'الاسم الكامل' },
      { name: 'city', type: 'TEXT', key: null, meaning: 'المدينة' },
      { name: 'grade_level', type: 'TEXT', key: null, meaning: 'الصف أو الصفة' },
      { name: 'phone', type: 'TEXT', key: null, meaning: 'رقم الهاتف (قد يكون فارغا NULL)' },
      { name: 'joined_date', type: 'TEXT', key: null, meaning: 'تاريخ التسجيل' },
    ],
  },
  {
    name: 'products',
    arabicName: 'المنتجات',
    description: 'القرطاسية والكتب ومستلزمات الحاسوب المتوفرة في المتجر.',
    columns: [
      { name: 'product_id', type: 'INTEGER', key: 'PK', meaning: 'رقم المنتج' },
      { name: 'name', type: 'TEXT', key: null, meaning: 'اسم المنتج' },
      { name: 'category_id', type: 'INTEGER', key: 'FK', ref: 'categories.category_id', meaning: 'رقم الفئة' },
      { name: 'price', type: 'REAL', key: null, meaning: 'السعر بالدينار الأردني' },
      { name: 'stock', type: 'INTEGER', key: null, meaning: 'الكمية المتوفرة في المخزون' },
    ],
  },
  {
    name: 'orders',
    arabicName: 'الطلبات',
    description: 'فواتير الشراء وحالة كل طلب (مكتمل، قيد التجهيز، ملغي).',
    columns: [
      { name: 'order_id', type: 'INTEGER', key: 'PK', meaning: 'رقم الطلب' },
      { name: 'customer_id', type: 'INTEGER', key: 'FK', ref: 'customers.customer_id', meaning: 'رقم العميل' },
      { name: 'order_date', type: 'TEXT', key: null, meaning: 'تاريخ الطلب' },
      { name: 'status', type: 'TEXT', key: null, meaning: 'حالة الطلب' },
      { name: 'notes', type: 'TEXT', key: null, meaning: 'ملاحظات (قد تكون NULL)' },
    ],
  },
  {
    name: 'order_items',
    arabicName: 'تفاصيل_الطلب',
    description: 'المنتجات والكميات وأسعار الوحدة داخل كل طلب.',
    columns: [
      { name: 'item_id', type: 'INTEGER', key: 'PK', meaning: 'رقم البند' },
      { name: 'order_id', type: 'INTEGER', key: 'FK', ref: 'orders.order_id', meaning: 'رقم الطلب' },
      { name: 'product_id', type: 'INTEGER', key: 'FK', ref: 'products.product_id', meaning: 'رقم المنتج' },
      { name: 'quantity', type: 'INTEGER', key: null, meaning: 'الكمية المطلوبة' },
      { name: 'unit_price', type: 'REAL', key: null, meaning: 'سعر الوحدة وقت الطلب' },
    ],
  },
];

export const SETUP = `
PRAGMA foreign_keys = ON;

CREATE TABLE categories (
  category_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  aisle TEXT NOT NULL
);

CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  city TEXT NOT NULL,
  grade_level TEXT NOT NULL,
  phone TEXT,
  joined_date TEXT NOT NULL
);

CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(category_id),
  price REAL NOT NULL,
  stock INTEGER NOT NULL
);

CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE order_items (
  item_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL
);

INSERT INTO categories (category_id, name, aisle) VALUES
(1, 'دفاتر وورق', 'A1'),
(2, 'أقلام وكتابة', 'A2'),
(3, 'مستلزمات الرسم', 'B1'),
(4, 'حقائب ومقالم', 'B2'),
(5, 'ملحقات الحاسوب', 'C1'),
(6, 'كتب ومراجع', 'C2'),
(7, 'أدوات الهندسة', 'D1'),
(8, 'إلكترونيات تعليمية', 'D2'),
(9, 'تنظيم الملفات', 'E1'),
(10, 'أدوات المختبر', 'E2'),
(11, 'وسائل العرض', 'F1'),
(12, 'مستلزمات الرياضة', 'F2');

INSERT INTO customers (customer_id, full_name, city, grade_level, phone, joined_date) VALUES
(1, 'راشد العتوم', 'عمّان', 'العاشر', '0791000101', '2025-09-02'),
(2, 'سلمى الحديدي', 'إربد', 'الحادي عشر', '0791000102', '2025-09-05'),
(3, 'طارق الشبول', 'عمّان', 'التاسع', NULL, '2025-09-10'),
(4, 'دانا الرواشدة', 'الزرقاء', 'العاشر', '0781000104', '2025-09-12'),
(5, 'كرم المومني', 'إربد', 'الثاني عشر', '0771000105', '2025-09-15'),
(6, 'لينا الطراونة', 'الكرك', 'الحادي عشر', NULL, '2025-09-18'),
(7, 'زيد الخوالدة', 'عمّان', 'العاشر', '0791000107', '2025-09-21'),
(8, 'نور الزعبي', 'العقبة', 'التاسع', '0781000108', '2025-10-01'),
(9, 'حمزة البشابشة', 'الزرقاء', 'الحادي عشر', '0771000109', '2025-10-04'),
(10, 'جود النعيمات', 'عمّان', 'الثاني عشر', '0791000110', '2025-10-07'),
(11, 'معاذ البطاينة', 'إربد', 'العاشر', NULL, '2025-10-12'),
(12, 'رند الكسواني', 'السلط', 'الحادي عشر', '0781000112', '2025-10-15'),
(13, 'باسل القضاة', 'مادبا', 'التاسع', '0791000113', '2025-10-20'),
(14, 'هيا العمري', 'عمّان', 'معلم', '0771000114', '2025-10-25'),
(15, 'عدي الدرابسة', 'العقبة', 'العاشر', '0781000115', '2025-11-01'),
(16, 'تالا المجالي', 'الكرك', 'التاسع', NULL, '2025-11-05');

INSERT INTO products (product_id, name, category_id, price, stock) VALUES
(1, 'دفتر سلك 100 ورقة', 1, 1.50, 85),
(2, 'دفتر رسم مقاس A4', 1, 2.75, 42),
(3, 'رزمة ورق طباعة 500 ورقة', 1, 4.50, 30),
(4, 'طقم أقلام حبر جاف', 2, 2.00, 60),
(5, 'قلم تحديد فسفوري', 2, 0.75, 110),
(6, 'علبة ألوان خشبية 24 لونا', 3, 6.50, 28),
(7, 'فرش رسم ناعمة (5 قطع)', 3, 4.25, 22),
(8, 'حقيبة ظهر مدرسية', 4, 18.00, 15),
(9, 'مقلمة قماشية بسحابين', 4, 3.50, 40),
(10, 'فأرة لاسلكية', 5, 9.50, 24),
(11, 'ذاكرة فلاش 64 جيجابايت', 5, 8.00, 35),
(12, 'سماعة رأس للتعلم', 5, 14.50, 18),
(13, 'مرجع برمجة بايثون الميسّر', 6, 11.00, 16),
(14, 'دليل قواعد البيانات العملية', 6, 12.50, 14),
(15, 'علبة هندسة معدنية', 7, 3.25, 50),
(16, 'آلة حاسبة علمية', 7, 15.00, 20),
(17, 'لوحة تجارب إلكترونية (Breadboard)', 8, 5.50, 26),
(18, 'حزمة أسلاك توصيل تعليمية', 8, 2.50, 45),
(19, 'ملف حفظ مشاريع BTEC', 9, 3.00, 55),
(20, 'نظارة وقاية لمختبر العلوم', 10, 4.00, 19);

INSERT INTO orders (order_id, customer_id, order_date, status, notes) VALUES
(1, 1, '2025-11-02', 'مكتمل', 'استلام من المقصف'),
(2, 2, '2025-11-03', 'مكتمل', NULL),
(3, 4, '2025-11-04', 'مكتمل', NULL),
(4, 1, '2025-11-05', 'قيد التجهيز', 'تغليف خاص'),
(5, 5, '2025-11-06', 'مكتمل', NULL),
(6, 7, '2025-11-07', 'ملغي', 'تغيير في القائمة'),
(7, 8, '2025-11-08', 'مكتمل', NULL),
(8, 2, '2025-11-09', 'مكتمل', 'طلب مشروع الصف'),
(9, 10, '2025-11-10', 'مكتمل', NULL),
(10, 11, '2025-11-11', 'قيد التجهيز', NULL),
(11, 3, '2025-11-12', 'مكتمل', NULL),
(12, 9, '2025-11-13', 'ملغي', 'إلغاء من الطالب'),
(13, 12, '2025-11-14', 'مكتمل', NULL),
(14, 14, '2025-11-15', 'مكتمل', 'طلب لمختبر الحاسوب'),
(15, 1, '2025-11-16', 'مكتمل', NULL),
(16, 6, '2025-11-17', 'قيد التجهيز', NULL),
(17, 10, '2025-11-18', 'مكتمل', NULL),
(18, 13, '2025-11-19', 'مكتمل', NULL),
(19, 4, '2025-11-20', 'ملغي', NULL),
(20, 5, '2025-11-21', 'مكتمل', 'تسليم صباحي'),
(21, 7, '2025-11-22', 'مكتمل', NULL),
(22, 14, '2025-11-23', 'مكتمل', NULL),
(23, 8, '2025-11-24', 'قيد التجهيز', NULL),
(24, 2, '2025-11-25', 'مكتمل', NULL);

INSERT INTO order_items (item_id, order_id, product_id, quantity, unit_price) VALUES
(1, 1, 1, 3, 1.50),
(2, 1, 4, 2, 2.00),
(3, 2, 13, 1, 11.00),
(4, 2, 19, 2, 3.00),
(5, 3, 8, 1, 18.00),
(6, 3, 9, 1, 3.50),
(7, 4, 10, 1, 9.50),
(8, 4, 11, 2, 8.00),
(9, 5, 16, 1, 15.00),
(10, 5, 15, 1, 3.25),
(11, 6, 6, 1, 6.50),
(12, 7, 2, 2, 2.75),
(13, 7, 6, 1, 6.50),
(14, 8, 14, 1, 12.50),
(15, 8, 1, 4, 1.50),
(16, 9, 12, 1, 14.50),
(17, 9, 11, 1, 8.00),
(18, 10, 17, 2, 5.50),
(19, 10, 18, 3, 2.50),
(20, 11, 5, 4, 0.75),
(21, 11, 1, 2, 1.50),
(22, 12, 3, 2, 4.50),
(23, 13, 7, 2, 4.25),
(24, 14, 10, 3, 9.50),
(25, 14, 12, 2, 14.50),
(26, 15, 19, 3, 3.00),
(27, 16, 13, 1, 11.00),
(28, 17, 3, 2, 4.50),
(29, 17, 4, 3, 2.00),
(30, 18, 15, 2, 3.25),
(31, 19, 9, 2, 3.50),
(32, 20, 14, 1, 12.50),
(33, 21, 16, 1, 15.00),
(34, 22, 17, 4, 5.50),
(35, 23, 1, 5, 1.50),
(36, 24, 8, 1, 18.00);
`;

export const CHALLENGES: SqlChallenge[] = [
  // Level 1: Basics
  {
    id: 'sql-01',
    level: 1,
    title: 'عرض أسماء المنتجات وأسعارها',
    prompt: 'اعرض عمودي الاسم (name) والسعر (price) لجميع المنتجات في جدول products.',
    hint: 'استخدم SELECT name, price FROM products;',
    solution: 'SELECT name, price FROM products;',
    ordered: false,
  },
  {
    id: 'sql-02',
    level: 1,
    title: 'تصفية المنتجات حسب السعر',
    prompt: 'اعرض اسم المنتج (name) وسعره (price) للمنتجات التي يزيد سعرها على 10 دنانير.',
    hint: 'أضف شرط WHERE price > 10.',
    solution: 'SELECT name, price FROM products WHERE price > 10;',
    ordered: false,
  },
  {
    id: 'sql-03',
    level: 1,
    title: 'شرطان معا باستخدام AND',
    prompt: 'اعرض الاسم الكامل (full_name) وتاريخ التسجيل (joined_date) للعملاء من مدينة «عمّان» الذين هم في الصف «العاشر».',
    hint: "استخدم WHERE city = 'عمّان' AND grade_level = 'العاشر'.",
    solution: "SELECT full_name, joined_date FROM customers WHERE city = 'عمّان' AND grade_level = 'العاشر';",
    ordered: false,
  },
  {
    id: 'sql-04',
    level: 1,
    title: 'الترتيب التنازلي (ORDER BY)',
    prompt: 'اعرض اسم المنتج (name) وسعره (price) لجميع المنتجات مرتبة من الأغلى إلى الأرخص، وعند التساوي حسب الاسم تصاعديا.',
    hint: 'استخدم ORDER BY price DESC, name ASC.',
    solution: 'SELECT name, price FROM products ORDER BY price DESC, name ASC;',
    ordered: true,
  },
  {
    id: 'sql-05',
    level: 1,
    title: 'أغلى 5 منتجات (LIMIT)',
    prompt: 'اعرض اسم المنتج (name) وسعره (price) لأغلى 5 منتجات في المتجر مرتبة من الأغلى إلى الأرخص.',
    hint: 'رتّب حسب price DESC ثم أضف LIMIT 5.',
    solution: 'SELECT name, price FROM products ORDER BY price DESC LIMIT 5;',
    ordered: true,
  },
  {
    id: 'sql-06',
    level: 1,
    title: 'القيم الفريدة (DISTINCT)',
    prompt: 'اعرض قائمة المدن (city) الموجودة في جدول customers دون تكرار.',
    hint: 'استخدم SELECT DISTINCT city FROM customers;',
    solution: 'SELECT DISTINCT city FROM customers;',
    ordered: false,
  },
  {
    id: 'sql-07',
    level: 1,
    title: 'البحث النمطي (LIKE)',
    prompt: 'اعرض اسم المنتج (name) وسعره (price) للمنتجات التي يبدأ اسمها بكلمة «دفتر».',
    hint: "استخدم WHERE name LIKE 'دفتر%'.",
    solution: "SELECT name, price FROM products WHERE name LIKE 'دفتر%';",
    ordered: false,
  },

  // Level 2: Filtering & Aggregation
  {
    id: 'sql-08',
    level: 2,
    title: 'نطاق القيم (BETWEEN)',
    prompt: 'اعرض اسم المنتج (name) وسعره (price) للمنتجات التي يتراوح سعرها بين 3 و10 دنانير (شاملا الطرفين).',
    hint: 'استخدم WHERE price BETWEEN 3 AND 10.',
    solution: 'SELECT name, price FROM products WHERE price BETWEEN 3 AND 10;',
    ordered: false,
  },
  {
    id: 'sql-09',
    level: 2,
    title: 'الانتماء لقائمة (IN)',
    prompt: 'اعرض الاسم الكامل (full_name) والمدينة (city) للعملاء من مدن «إربد» أو «الزرقاء» أو «العقبة».',
    hint: "استخدم WHERE city IN ('إربد', 'الزرقاء', 'العقبة').",
    solution: "SELECT full_name, city FROM customers WHERE city IN ('إربد', 'الزرقاء', 'العقبة');",
    ordered: false,
  },
  {
    id: 'sql-10',
    level: 2,
    title: 'البحث عن القيم الفارغة (IS NULL)',
    prompt: 'اعرض الاسم الكامل (full_name) والمدينة (city) للعملاء الذين لا يملكون رقم هاتف مسجل.',
    hint: 'لا تستخدم = NULL بل استخدم WHERE phone IS NULL.',
    solution: 'SELECT full_name, city FROM customers WHERE phone IS NULL;',
    ordered: false,
  },
  {
    id: 'sql-11',
    level: 2,
    title: 'عدّ الصفوف (COUNT)',
    prompt: 'احسب عدد الطلبات التي حالتها «مكتمل» في جدول orders (نتيجة واحدة).',
    hint: "استخدم SELECT COUNT(*) FROM orders WHERE status = 'مكتمل'.",
    solution: "SELECT COUNT(*) AS completed_orders FROM orders WHERE status = 'مكتمل';",
    ordered: false,
  },
  {
    id: 'sql-12',
    level: 2,
    title: 'المجموع والمتوسط (SUM وAVG)',
    prompt: 'احسب في صف واحد: إجمالي الكميات في المخزون (SUM(stock)) ومتوسط أسعار المنتجات (AVG(price)) من جدول products.',
    hint: 'استخدم SELECT SUM(stock), AVG(price) FROM products;',
    solution: 'SELECT SUM(stock) AS total_stock, AVG(price) AS avg_price FROM products;',
    ordered: false,
  },
  {
    id: 'sql-13',
    level: 2,
    title: 'التجميع حسب المدينة (GROUP BY)',
    prompt: 'اعرض كل مدينة (city) وعدد العملاء فيها، مرتبة من الأكثر عملاء إلى الأقل ثم باسم المدينة.',
    hint: 'استخدم GROUP BY city مع COUNT(*) وORDER BY COUNT(*) DESC, city ASC.',
    solution: 'SELECT city, COUNT(*) AS customer_count FROM customers GROUP BY city ORDER BY customer_count DESC, city ASC;',
    ordered: true,
  },
  {
    id: 'sql-14',
    level: 2,
    title: 'تصفية المجموعات (HAVING)',
    prompt: 'اعرض رقم الفئة (category_id) وعدد المنتجات فيها، للفئات التي تحتوي على 3 منتجات أو أكثر.',
    hint: 'اجمع بـ GROUP BY category_id ثم صفّ بـ HAVING COUNT(*) >= 3.',
    solution: 'SELECT category_id, COUNT(*) AS product_count FROM products GROUP BY category_id HAVING COUNT(*) >= 3;',
    ordered: false,
  },

  // Level 3: Joins & Subqueries
  {
    id: 'sql-15',
    level: 3,
    title: 'الربط الداخلي (INNER JOIN)',
    prompt: 'اعرض اسم المنتج (products.name) واسم فئته (categories.name) وسعر المنتج (price).',
    hint: 'اربط products مع categories عبر p.category_id = c.category_id.',
    solution: 'SELECT p.name AS product_name, c.name AS category_name, p.price FROM products p INNER JOIN categories c ON p.category_id = c.category_id;',
    ordered: false,
  },
  {
    id: 'sql-16',
    level: 3,
    title: 'ربط العملاء بالطلبات مع التجميع',
    prompt: 'اعرض الاسم الكامل لكل عميل (full_name) وعدد طلباته، للعملاء الذين لديهم طلب واحد على الأقل، مرتبين حسب عدد الطلبات تنازليا ثم الاسم تصاعديا.',
    hint: 'استخدم INNER JOIN بين customers وorders ثم GROUP BY c.customer_id, c.full_name.',
    solution: 'SELECT c.full_name, COUNT(o.order_id) AS order_count FROM customers c INNER JOIN orders o ON c.customer_id = o.customer_id GROUP BY c.customer_id, c.full_name ORDER BY order_count DESC, c.full_name ASC;',
    ordered: true,
  },
  {
    id: 'sql-17',
    level: 3,
    title: 'قيمة كل طلب مكتمل',
    prompt: 'اعرض رقم الطلب (order_id) وإجمالي قيمته (مجموع quantity * unit_price) للطلبات التي حالتها «مكتمل» فقط، مرتبة من الأعلى قيمة إلى الأدنى.',
    hint: "اربط orders مع order_items، صفّ status = 'مكتمل'، واجمع SUM(oi.quantity * oi.unit_price).",
    solution: "SELECT o.order_id, SUM(oi.quantity * oi.unit_price) AS order_total FROM orders o INNER JOIN order_items oi ON o.order_id = oi.order_id WHERE o.status = 'مكتمل' GROUP BY o.order_id ORDER BY order_total DESC, o.order_id ASC;",
    ordered: true,
  },
  {
    id: 'sql-18',
    level: 3,
    title: 'الربط الأيسر (LEFT JOIN)',
    prompt: 'اعرض الاسم الكامل لجميع العملاء (full_name) وعدد طلبات كل عميل (بما في ذلك من لديه 0 طلبات)، مرتبين حسب customer_id تصاعديا.',
    hint: 'استخدم LEFT JOIN مع COUNT(o.order_id) وليس COUNT(*).',
    solution: 'SELECT c.full_name, COUNT(o.order_id) AS order_count FROM customers c LEFT JOIN orders o ON c.customer_id = o.customer_id GROUP BY c.customer_id, c.full_name ORDER BY c.customer_id ASC;',
    ordered: true,
  },
  {
    id: 'sql-19',
    level: 3,
    title: 'المنتجات التي لم تُطلب أبدا',
    prompt: 'اعرض رقم المنتج (product_id) واسمه (name) للمنتجات التي لم تظهر في جدول order_items مطلقا.',
    hint: 'استخدم LEFT JOIN مع order_items ثم WHERE oi.item_id IS NULL.',
    solution: 'SELECT p.product_id, p.name FROM products p LEFT JOIN order_items oi ON p.product_id = oi.product_id WHERE oi.item_id IS NULL;',
    ordered: false,
  },
  {
    id: 'sql-20',
    level: 3,
    title: 'استعلام فرعي للمقارنة بالمتوسط',
    prompt: 'اعرض اسم المنتج (name) وسعره (price) للمنتجات التي يفوق سعرها متوسط أسعار جميع المنتجات، مرتبة من الأغلى إلى الأرخص.',
    hint: 'استخدم WHERE price > (SELECT AVG(price) FROM products).',
    solution: 'SELECT name, price FROM products WHERE price > (SELECT AVG(price) FROM products) ORDER BY price DESC;',
    ordered: true,
  },
  {
    id: 'sql-21',
    level: 3,
    title: 'استعلام فرعي باستخدام IN',
    prompt: 'اعرض الاسم الكامل (full_name) والمدينة (city) للعملاء الذين لديهم طلب واحد على الأقل حالته «ملغي».',
    hint: "استخدم WHERE customer_id IN (SELECT customer_id FROM orders WHERE status = 'ملغي').",
    solution: "SELECT full_name, city FROM customers WHERE customer_id IN (SELECT customer_id FROM orders WHERE status = 'ملغي');",
    ordered: false,
  },

  // Level 4: Data Modification (DML)
  {
    id: 'sql-22',
    level: 4,
    title: 'إضافة فئة جديدة (INSERT)',
    prompt: 'أضف إلى جدول categories فئة جديدة برقم 13 واسم «أدوات الروبوتات» وفي الممر «G1».',
    hint: "استخدم INSERT INTO categories (category_id, name, aisle) VALUES (13, 'أدوات الروبوتات', 'G1');",
    solution: "INSERT INTO categories (category_id, name, aisle) VALUES (13, 'أدوات الروبوتات', 'G1');",
    ordered: true,
    verify: 'SELECT category_id, name, aisle FROM categories ORDER BY category_id;',
  },
  {
    id: 'sql-23',
    level: 4,
    title: 'إضافة عميل جديد (INSERT)',
    prompt: 'أضف عميلا جديدا في جدول customers برقم 17 واسم «فارس النسور» من مدينة «عمّان» في الصف «العاشر» برقم هاتف NULL وتاريخ تسجيل «2025-12-01».',
    hint: "استخدم INSERT INTO customers (customer_id, full_name, city, grade_level, phone, joined_date) VALUES (...);",
    solution: "INSERT INTO customers (customer_id, full_name, city, grade_level, phone, joined_date) VALUES (17, 'فارس النسور', 'عمّان', 'العاشر', NULL, '2025-12-01');",
    ordered: true,
    verify: 'SELECT customer_id, full_name, city, grade_level, phone, joined_date FROM customers ORDER BY customer_id;',
  },
  {
    id: 'sql-24',
    level: 4,
    title: 'تحديث منتج محدد (UPDATE)',
    prompt: 'حدّث جدول products لتصبح كمية المخزون (stock) للمنتج رقم 8 تساوي 25 وسعره 17.50.',
    hint: 'استخدم UPDATE products SET stock = 25, price = 17.50 WHERE product_id = 8;',
    solution: 'UPDATE products SET stock = 25, price = 17.50 WHERE product_id = 8;',
    ordered: true,
    verify: 'SELECT product_id, name, price, stock FROM products ORDER BY product_id;',
  },
  {
    id: 'sql-25',
    level: 4,
    title: 'تحديث جماعي بشرط (UPDATE)',
    prompt: 'حدّث جميع الطلبات التي حالتها «قيد التجهيز» في جدول orders لتصبح حالتها «مكتمل».',
    hint: "استخدم UPDATE orders SET status = 'مكتمل' WHERE status = 'قيد التجهيز';",
    solution: "UPDATE orders SET status = 'مكتمل' WHERE status = 'قيد التجهيز';",
    ordered: true,
    verify: 'SELECT order_id, status FROM orders ORDER BY order_id;',
  },
  {
    id: 'sql-26',
    level: 4,
    title: 'حذف صفوف بشرط (DELETE)',
    prompt: 'احذف من جدول customers العملاء الذين لم يجروا أي طلب مطلقا (استخدم NOT IN مع جدول orders).',
    hint: 'استخدم DELETE FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM orders);',
    solution: 'DELETE FROM customers WHERE customer_id NOT IN (SELECT customer_id FROM orders);',
    ordered: true,
    verify: 'SELECT customer_id, full_name FROM customers ORDER BY customer_id;',
  },
];

export const FREE_SQL_EXAMPLES: { title: string; sql: string }[] = [
  {
    title: 'أفضل 5 منتجات مبيعا',
    sql: `SELECT p.name AS product_name,
       SUM(oi.quantity) AS total_sold,
       ROUND(SUM(oi.quantity * oi.unit_price), 2) AS revenue
FROM products p
INNER JOIN order_items oi ON p.product_id = oi.product_id
INNER JOIN orders o ON oi.order_id = o.order_id
WHERE o.status = 'مكتمل'
GROUP BY p.product_id, p.name
ORDER BY revenue DESC
LIMIT 5;`,
  },
  {
    title: 'ملخص المبيعات حسب المدينة',
    sql: `SELECT c.city,
       COUNT(DISTINCT o.order_id) AS orders_count,
       ROUND(SUM(oi.quantity * oi.unit_price), 2) AS total_sales
FROM customers c
INNER JOIN orders o ON c.customer_id = o.customer_id
INNER JOIN order_items oi ON o.order_id = oi.order_id
WHERE o.status = 'مكتمل'
GROUP BY c.city
ORDER BY total_sales DESC;`,
  },
  {
    title: 'الفئات التي بلا منتجات',
    sql: `SELECT c.category_id, c.name, c.aisle
FROM categories c
LEFT JOIN products p ON c.category_id = p.category_id
WHERE p.product_id IS NULL;`,
  },
];

/**
 * Builds a Python script that runs SETUP and the student's SQL in a fresh in-memory SQLite DB
 * and prints one JSON line:
 *   {"columns": [], "rows": [], "changed": n, "error": null|string, "truncated": bool}
 */
export function buildQuery(sql: string, setup: string): string {
  const setupJson = JSON.stringify(setup);
  const sqlJson = JSON.stringify(sql);

  return `import json, sqlite3

_SETUP = json.loads(${JSON.stringify(setupJson)})
_SQL = json.loads(${JSON.stringify(sqlJson)})
_MAX_ROWS = 200

def _split_statements(text):
    stmts = []
    buf = []
    in_single = False
    in_double = False
    in_line_comment = False
    in_block_comment = False
    i = 0
    n = len(text)
    while i < n:
        ch = text[i]
        nxt = text[i + 1] if i + 1 < n else ''
        if in_line_comment:
            buf.append(ch)
            if ch == '\\n':
                in_line_comment = False
            i += 1
            continue
        if in_block_comment:
            buf.append(ch)
            if ch == '*' and nxt == '/':
                buf.append(nxt)
                in_block_comment = False
                i += 2
                continue
            i += 1
            continue
        if in_single:
            buf.append(ch)
            if ch == "'":
                if nxt == "'":
                    buf.append(nxt)
                    i += 2
                    continue
                in_single = False
            i += 1
            continue
        if in_double:
            buf.append(ch)
            if ch == '"':
                if nxt == '"':
                    buf.append(nxt)
                    i += 2
                    continue
                in_double = False
            i += 1
            continue
        if ch == '-' and nxt == '-':
            buf.append(ch)
            buf.append(nxt)
            in_line_comment = True
            i += 2
            continue
        if ch == '/' and nxt == '*':
            buf.append(ch)
            buf.append(nxt)
            in_block_comment = True
            i += 2
            continue
        if ch == "'":
            in_single = True
            buf.append(ch)
            i += 1
            continue
        if ch == '"':
            in_double = True
            buf.append(ch)
            i += 1
            continue
        if ch == ';':
            part = ''.join(buf).strip()
            if part:
                stmts.append(part)
            buf = []
            i += 1
            continue
        buf.append(ch)
        i += 1
    tail = ''.join(buf).strip()
    if tail:
        stmts.append(tail)
    return stmts

_out = {'columns': [], 'rows': [], 'changed': 0, 'error': None, 'truncated': False}
_conn = sqlite3.connect(':memory:')
try:
    _conn.executescript(_SETUP)
    _before_changes = _conn.total_changes
    _stmts = _split_statements(_SQL)
    _cur = _conn.cursor()
    for _stmt in _stmts:
        _cur.execute(_stmt)
        if _cur.description is not None:
            _cols = [d[0] for d in _cur.description]
            _fetched = _cur.fetchmany(_MAX_ROWS + 1)
            _trunc = len(_fetched) > _MAX_ROWS
            if _trunc:
                _fetched = _fetched[:_MAX_ROWS]
            _out['columns'] = _cols
            _out['rows'] = [list(r) for r in _fetched]
            _out['truncated'] = _trunc
    _out['changed'] = max(0, _conn.total_changes - _before_changes)
except Exception as _e:
    _out['error'] = str(_e)
finally:
    _conn.close()

print(json.dumps(_out, ensure_ascii=False))
`;
}

export function parseQueryOutput(out: string): SqlQueryResult {
  const lines = out
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    try {
      const parsed = JSON.parse(lines[i]) as Partial<SqlQueryResult>;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.columns) && Array.isArray(parsed.rows)) {
        return {
          columns: parsed.columns.map(String),
          rows: parsed.rows as (string | number | null)[][],
          changed: typeof parsed.changed === 'number' ? parsed.changed : 0,
          error: typeof parsed.error === 'string' ? parsed.error : null,
          truncated: Boolean(parsed.truncated),
        };
      }
    } catch {
      // try earlier line
    }
  }
  return {
    columns: [],
    rows: [],
    changed: 0,
    error: 'تعذّر قراءة نتيجة الاستعلام.',
    truncated: false,
  };
}

function asNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
}

function cellEqual(a: unknown, b: unknown, tol = 1e-4): boolean {
  if (a === null || a === undefined) return b === null || b === undefined;
  if (b === null || b === undefined) return false;
  const na = asNumber(a);
  const nb = asNumber(b);
  if (na !== null && nb !== null) {
    return Math.abs(na - nb) <= tol;
  }
  return String(a).trim() === String(b).trim();
}

function rowEqual(ra: unknown[], rb: unknown[]): boolean {
  if (ra.length !== rb.length) return false;
  for (let i = 0; i < ra.length; i += 1) {
    if (!cellEqual(ra[i], rb[i])) return false;
  }
  return true;
}

function rowSortKey(row: unknown[]): string {
  return row
    .map((c) => {
      if (c === null || c === undefined) return '\u0000';
      const n = asNumber(c);
      if (n !== null) return `N:${n.toFixed(4)}`;
      return `S:${String(c).trim()}`;
    })
    .join('\u0001');
}

export function compareResults(
  a: Pick<SqlQueryResult, 'columns' | 'rows' | 'error'>,
  b: Pick<SqlQueryResult, 'columns' | 'rows' | 'error'>,
  ordered: boolean,
): { ok: boolean; message: string } {
  if (a.error) {
    return { ok: false, message: 'حدث خطأ في الاستعلام؛ أصلح الخطأ أولا ثم أعد التحقق.' };
  }
  if (b.error) {
    return { ok: false, message: 'تعذّر تشغيل المرجع للمقارنة.' };
  }
  if (a.columns.length !== b.columns.length) {
    return {
      ok: false,
      message: `عدد الأعمدة غير مطابق: أعدتَ ${a.columns.length} والمطلوب ${b.columns.length}.`,
    };
  }
  if (a.rows.length !== b.rows.length) {
    return {
      ok: false,
      message: `عدد الصفوف غير مطابق: أعدتَ ${a.rows.length} والمطلوب ${b.rows.length}.`,
    };
  }

  if (ordered) {
    for (let i = 0; i < a.rows.length; i += 1) {
      if (!rowEqual(a.rows[i], b.rows[i])) {
        // Check if values match when unordered so we can give a specific order hint
        const sa = [...a.rows].sort((x, y) => rowSortKey(x).localeCompare(rowSortKey(y)));
        const sb = [...b.rows].sort((x, y) => rowSortKey(x).localeCompare(rowSortKey(y)));
        const sameSet = sa.every((r, idx) => rowEqual(r, sb[idx]));
        if (sameSet) {
          return {
            ok: false,
            message: 'البيانات صحيحة لكن الترتيب غير مطابق. راجع جملة ORDER BY واتجاه الترتيب (ASC / DESC).',
          };
        }
        return {
          ok: false,
          message: `القيم في الصف رقم ${i + 1} لا تطابق النتيجة المطلوبة. راجع الشروط أو الأعمدة المختارة.`,
        };
      }
    }
    return { ok: true, message: 'إجابة صحيحة! تطابقت القيم والترتيب تماما.' };
  }

  const sa = [...a.rows].sort((x, y) => rowSortKey(x).localeCompare(rowSortKey(y)));
  const sb = [...b.rows].sort((x, y) => rowSortKey(x).localeCompare(rowSortKey(y)));
  for (let i = 0; i < sa.length; i += 1) {
    if (!rowEqual(sa[i], sb[i])) {
      return {
        ok: false,
        message: 'الصفوف الناتجة لا تطابق القيم المطلوبة. راجع شروط WHERE أو الأعمدة المختارة.',
      };
    }
  }
  return { ok: true, message: 'إجابة صحيحة! تطابقت جميع الصفوف والقيم.' };
}

/** Strips SQL comments and string literals before detecting clauses. */
function stripSqlStringsAndComments(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/'(?:''|[^'])*'/g, "''");
}

export function detectSqlClauses(sql: string): SqlClauseId[] {
  const cleaned = stripSqlStringsAndComments(sql).toUpperCase();
  const found: SqlClauseId[] = [];
  if (/\bFROM\b/.test(cleaned)) found.push('FROM');
  if (/\bWHERE\b/.test(cleaned)) found.push('WHERE');
  if (/\bGROUP\s+BY\b/.test(cleaned)) found.push('GROUP BY');
  if (/\bHAVING\b/.test(cleaned)) found.push('HAVING');
  if (/\bSELECT\b/.test(cleaned)) found.push('SELECT');
  if (/\bORDER\s+BY\b/.test(cleaned)) found.push('ORDER BY');
  if (/\bLIMIT\b/.test(cleaned)) found.push('LIMIT');
  return found;
}

export function explainSqlError(error: string): { title: string; text: string } {
  const e = error.trim();
  const noTable = e.match(/no such table:\s*(\S+)/i);
  if (noTable) {
    return {
      title: `جدول غير موجود (${noTable[1]})`,
      text: `لم يُعثر على الجدول «${noTable[1]}». تحقّق من اسمه في مستعرض المخطط: categories، customers، products، orders، order_items.`,
    };
  }
  const noCol = e.match(/no such column:\s*(\S+)/i);
  if (noCol) {
    return {
      title: `عمود غير موجود (${noCol[1]})`,
      text: `العمود «${noCol[1]}» غير موجود في الجدول المحدد. إذا كنت تقصد نصا عربيا أو إنجليزيا فضعه بين علامتي تنصيص مفردتين ('نص').`,
    };
  }
  const ambig = e.match(/ambiguous column name:\s*(\S+)/i);
  if (ambig) {
    return {
      title: `اسم عمود غامض (${ambig[1]})`,
      text: `العمود «${ambig[1]}» موجود في أكثر من جدول في الربط (JOIN). اسبقه باسم الجدول أو اسمه المختصر مثل p.${ambig[1]}.`,
    };
  }
  if (/syntax error/i.test(e)) {
    return {
      title: 'خطأ في صياغة SQL (Syntax Error)',
      text: 'راجع ترتيب الجمل (SELECT ثم FROM ثم WHERE ثم GROUP BY ثم ORDER BY)، وتحقّق من الفواصل والأقواس وعلامات التنصيص المفردة.',
    };
  }
  if (/FOREIGN KEY constraint failed/i.test(e)) {
    return {
      title: 'مخالفة قيد المفتاح الأجنبي (FOREIGN KEY)',
      text: 'حاولت إضافة رقم مرجعي غير موجود في الجدول الأب أو حذف صف مرتبط بصفوف في جدول آخر.',
    };
  }
  if (/UNIQUE constraint failed/i.test(e)) {
    return {
      title: 'مخالفة قيد التفرد (UNIQUE / PRIMARY KEY)',
      text: 'القيمة التي أدخلتها للمفتاح الأساسي موجودة مسبقا في الجدول. اختر رقما غير مستخدم.',
    };
  }
  if (/NOT NULL constraint failed/i.test(e)) {
    return {
      title: 'قيمة مطلوبة ناقصة (NOT NULL)',
      text: 'أحد الأعمدة المطلوبة لم يحصل على قيمة في جملة INSERT أو UPDATE.',
    };
  }
  if (/misuse of aggregate/i.test(e)) {
    return {
      title: 'استخدام غير صحيح لدالة تجميع',
      text: 'لا يمكن وضع دوال التجميع مثل COUNT أو SUM داخل WHERE. استخدم HAVING بدلا من WHERE لتصفية المجموعات.',
    };
  }
  if (/no such function/i.test(e)) {
    return {
      title: 'دالة غير معروفة',
      text: 'اسم الدالة غير مدعوم في SQLite. الدوال الشائعة هنا هي COUNT وSUM وAVG وMIN وMAX وROUND وLENGTH.',
    };
  }
  return {
    title: 'تعذّر تنفيذ الاستعلام',
    text: 'راجع نص الاستعلام وأسماء الجداول والأعمدة، ثم اقرأ رسالة SQLite الأصلية أدناه.',
  };
}

export interface SqlToken {
  text: string;
  kind: 'keyword' | 'string' | 'number' | 'comment' | 'plain';
}

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'BETWEEN', 'LIKE', 'IS', 'NULL',
  'ORDER', 'BY', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'DISTINCT', 'AS', 'GROUP', 'HAVING',
  'JOIN', 'INNER', 'LEFT', 'RIGHT', 'OUTER', 'ON', 'INSERT', 'INTO', 'VALUES', 'UPDATE',
  'SET', 'DELETE', 'CREATE', 'TABLE', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'CASE',
  'WHEN', 'THEN', 'ELSE', 'END', 'EXISTS', 'UNION', 'ALL',
]);

/** Tokenizes SQL into safe React text spans (zero HTML injection). */
export function tokenizeSql(sql: string): SqlToken[] {
  const tokens: SqlToken[] = [];
  const regex = /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(sql)) !== null) {
    if (m.index > lastIndex) {
      tokens.push({ text: sql.slice(lastIndex, m.index), kind: 'plain' });
    }
    const val = m[0];
    if (val.startsWith('--') || val.startsWith('/*')) {
      tokens.push({ text: val, kind: 'comment' });
    } else if (val.startsWith("'")) {
      tokens.push({ text: val, kind: 'string' });
    } else if (/^\d/.test(val)) {
      tokens.push({ text: val, kind: 'number' });
    } else if (SQL_KEYWORDS.has(val.toUpperCase())) {
      tokens.push({ text: val, kind: 'keyword' });
    } else {
      tokens.push({ text: val, kind: 'plain' });
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < sql.length) {
    tokens.push({ text: sql.slice(lastIndex), kind: 'plain' });
  }
  return tokens;
}
