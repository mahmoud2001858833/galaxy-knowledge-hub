/**
 * Fictional phishing messages (18 items) and URL anatomy drills (10 items).
 * Uses ONLY reserved domains (example.com / example.org / example.net / example.edu)
 * and invented Arabic organisation names — never real brands or banks.
 */

export type MessageChannel = 'email' | 'sms' | 'login' | 'social';

export interface MessagePart {
  id: string;
  slot: 'sender' | 'subject' | 'body' | 'link' | 'footer';
  label: string;
  text: string;
  dir?: 'ltr' | 'rtl';
  suspicious: boolean;
  clue: string;
}

export interface PhishMessage {
  id: string;
  channel: MessageChannel;
  title: string;
  isPhish: boolean;
  summary: string;
  parts: MessagePart[];
}

export const CHANNEL_LABELS: Record<MessageChannel, string> = {
  email: 'بريد إلكتروني',
  sms: 'رسالة نصية SMS',
  login: 'صفحة تسجيل دخول',
  social: 'رسالة تواصل اجتماعي',
};

export const PHISH_MESSAGES: readonly PhishMessage[] = [
  // 1 - Phish Email
  {
    id: 'ph-01',
    channel: 'email',
    title: 'إشعار إغلاق حساب مصرفي تجريبي',
    isPhish: true,
    summary: 'تصيّد احتيالي: يجمع بين نطاق مرسل مزيف واستعجال شديد ورابط خارجي غير رسمي.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'alerts@horizon-bank-security.example.net', dir: 'ltr', suspicious: true, clue: 'نطاق البنك الافتراضي الرسمي هو example.com وليس نطاقا فرعيا غريبا ينتهي بـ example.net.' },
      { id: 'h', slot: 'subject', label: 'الموضوع', text: 'عاجل جدا: سيتم إغلاق حسابك خلال ساعتين!', suspicious: true, clue: 'التهديد بإغلاق فوري خلال ساعتين أسلوب ضغط نفسي لمنعك من التحقق.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'عزيزي العميل، رصدنا نشاطا مشبوها. أدخل رقم بطاقتك والرمز السري الآن لتجنب التجميد الدائم.', suspicious: true, clue: 'التحية العامة «عزيزي العميل» وطلب الرمز السري علامتان بارزتان للتصيّد.' },
      { id: 'l', slot: 'link', label: 'الرابط', text: 'http://horizon-bank.verify-now.example.org/login', dir: 'ltr', suspicious: true, clue: 'الرابط يستخدم HTTP غير المشفر ونطاقه الحقيقي verify-now.example.org وليس البنك.' },
    ],
  },
  // 2 - Legitimate Email
  {
    id: 'ph-02',
    channel: 'email',
    title: 'تذكير موعد تسليم مشروع المختبر',
    isPhish: false,
    summary: 'رسالة سليمة: مرسلة من النطاق المدرسي الصحيح، موجهة بالاسم، ولا تطلب بيانات سرية.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'm.salem@nahda-school.example.edu', dir: 'ltr', suspicious: false, clue: 'عنوان معلم المادة ينتمي إلى النطاق التعليمي الرسمي للمدرسة.' },
      { id: 'h', slot: 'subject', label: 'الموضوع', text: 'تذكير: تسليم مسودة وحدة الشبكات يوم الخميس', suspicious: false, clue: 'موضوع واضح وطبيعي بلا تهديد أو استعجال مبالغ فيه.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'مرحبا رامي، تذكير برفع ملف التقرير على بوابة المدرسة المعتادة قبل الساعة الثالثة عصرا. لا ترد على هذه الرسالة بكلمة مرورك.', suspicious: false, clue: 'الرسالة تخاطبك باسمك وتوجهك للبوابة المعتادة دون طلب أي معلومات حساسة.' },
      { id: 'l', slot: 'link', label: 'الرابط', text: 'https://portal.nahda-school.example.edu/assignments', dir: 'ltr', suspicious: false, clue: 'الرابط مشفر بـ HTTPS ويتطابق مع النطاق التعليمي الرسمي.' },
    ],
  },
  // 3 - Phish SMS
  {
    id: 'ph-03',
    channel: 'sms',
    title: 'رسالة طرد بريدي معلّق',
    isPhish: true,
    summary: 'تصيّد عبر الرسائل النصية (Smishing): يطلب دفع رسوم عبر رابط مشبوه لم يطلبه المستخدم.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: '+00-555-0194 (رقم مجهول)', dir: 'ltr', suspicious: true, clue: 'رسائل شركات التوصيل الرسمية لا تصل من رقم شخصي عشوائي.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'شركة البتراء السريعة: تعذر تسليم طردك بسبب نقص العنوان. ادفع 1.5 دينار رسوم إعادة شحن اليوم وإلا سيعاد الطرد.', suspicious: true, clue: 'طلب دفع مبلغ صغير على عجل دون رقم تتبع حقيقي حيلة شائعة لسرقة بيانات البطاقة.' },
      { id: 'l', slot: 'link', label: 'الرابط', text: 'https://petra-post-fee.example.net/pay-card', dir: 'ltr', suspicious: true, clue: 'نطاق غير رسمي يطلب مباشرة إدخال البطاقة.' },
    ],
  },
  // 4 - Legitimate SMS
  {
    id: 'ph-04',
    channel: 'sms',
    title: 'رمز تحقق طلبته بنفسك',
    isPhish: false,
    summary: 'رسالة سليمة: رمز تحقق لمرة واحدة طلبته للتو، بلا روابط ومع تحذير واضح بعدم مشاركته.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'MadariEdu', dir: 'ltr', suspicious: false, clue: 'اسم مرسل معروف لمنصة مداري التعليمية التي سجلت الدخول إليها للتو.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'رمز التحقق لتسجيل الدخول إلى حسابك في منصة مداري هو: 482910. صالح لمدة 5 دقائق. لا تشارك هذا الرمز مع أي شخص.', suspicious: false, clue: 'لا يحتوي على روابط مشبوهة ويحذرك من مشاركة الرمز مع الآخرين.' },
    ],
  },
  // 5 - Phish Login Page
  {
    id: 'ph-05',
    channel: 'login',
    title: 'بوابة بريد المدرسة المقلّدة',
    isPhish: true,
    summary: 'صفحة دخول مزيفة: تحاكي تصميم البوابة لكن شريط العنوان يكشف نطاقا مختلفا وبروتوكول HTTP.',
    parts: [
      { id: 'l', slot: 'link', label: 'شريط العنوان', text: 'http://nahda-school.example.edu.login-check.example.net/', dir: 'ltr', suspicious: true, clue: 'النطاق الحقيقي هو login-check.example.net، أما اسم المدرسة فمجرد نطاق فرعي مضلل، والاتصال غير مشفر HTTP.' },
      { id: 'h', slot: 'subject', label: 'العنوان', text: 'بوابة الطلبة - تجديد كلمة المرور السنوي', suspicious: false, clue: 'العنوان وحده يبدو مألوفا؛ لذلك يجب فحص شريط العنوان والحقول دائما.' },
      { id: 'b', slot: 'body', label: 'الحقول المطلوبة', text: 'اسم المستخدم + كلمة المرور الحالية + الرقم الوطني + رقم بطاقة ولي الأمر', suspicious: true, clue: 'طلب الرقم الوطني وبطاقة الدفع لتجديد كلمة مرور مدرسية مؤشر قوي على الاحتيال.' },
    ],
  },
  // 6 - Legitimate Login Page
  {
    id: 'ph-06',
    channel: 'login',
    title: 'صفحة دخول المكتبة الرقمية',
    isPhish: false,
    summary: 'صفحة سليمة: النطاق صحيح ومشفر بـ HTTPS وتطلب فقط بيانات الدخول المعتادة.',
    parts: [
      { id: 'l', slot: 'link', label: 'شريط العنوان', text: 'https://library.nahda-school.example.edu/signin', dir: 'ltr', suspicious: false, clue: 'بروتوكول HTTPS ونطاق ينتمي فعليا إلى nahda-school.example.edu.' },
      { id: 'h', slot: 'subject', label: 'العنوان', text: 'تسجيل الدخول إلى المكتبة الرقمية المدرسية', suspicious: false, clue: 'عنوان واضح ومتسق مع الموقع.' },
      { id: 'b', slot: 'body', label: 'الحقول المطلوبة', text: 'البريد المدرسي + كلمة المرور (مع خيار التحقق بخطوتين)', suspicious: false, clue: 'تطلب بيانات الدخول المعتادة فقط دون أي معلومات مالية أو غريبة.' },
    ],
  },
  // 7 - Phish Social Message
  {
    id: 'ph-07',
    channel: 'social',
    title: 'رسالة ربح جائزة هاتف جديد',
    isPhish: true,
    summary: 'تصيّد اجتماعي: وعد بجائزة غير واقعية وطلب تحويل رمز تحقق أو فتح رابط مختصر مجهول.',
    parts: [
      { id: 's', slot: 'sender', label: 'الحساب', text: '@sindbad_giveaway_2026_official99', dir: 'ltr', suspicious: true, clue: 'اسم حساب عشوائي بأرقام زائدة يقلد متجر السندباد الافتراضي.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'مبروك! فزت بهاتف ذكي في سحب اليوم. أرسل لنا رمز التحقق الذي سيصل هاتفك الآن وسجّل بياناتك خلال 10 دقائق قبل إلغاء الجائزة.', suspicious: true, clue: 'طلب رمز التحقق الواصل لهاتفك حيلة مباشرة لسرقة حسابك، والمهلة القصيرة للضغط عليك.' },
      { id: 'l', slot: 'link', label: 'الرابط', text: 'https://prize-claim-fast.example.org/win?id=991', dir: 'ltr', suspicious: true, clue: 'رابط خارجي لا ينتمي إلى نطاق المتجر الرسمي.' },
    ],
  },
  // 8 - Legitimate Social Message
  {
    id: 'ph-08',
    channel: 'social',
    title: 'إعلان نادي البرمجة المدرسي',
    isPhish: false,
    summary: 'رسالة سليمة: من حساب النادي المعروف، تدعو لورشة داخل المدرسة ولا تطلب كلمات مرور أو دفعا.',
    parts: [
      { id: 's', slot: 'sender', label: 'الحساب', text: '@nahda_coding_club (حساب النادي المعتمد)', dir: 'ltr', suspicious: false, clue: 'الحساب الرسمي المعروف لنادي البرمجة في المدرسة.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'ورشة أساسيات الشبكات ستعقد يوم الثلاثاء في مختبر الحاسوب الثاني الساعة 12:30. التسجيل لدى مشرف المختبر مباشرة.', suspicious: false, clue: 'التفاصيل منطقية ولا توجد روابط مشبوهة أو طلب بيانات شخصية.' },
    ],
  },
  // 9 - Phish Email (CEO / Principal Fraud)
  {
    id: 'ph-09',
    channel: 'email',
    title: 'طلب بطاقات هدايا باسم الإدارة',
    isPhish: true,
    summary: 'انتحال شخصية إدارية: يطلب شراء بطاقات هدايا بسرية ومن بريد مجاني غير رسمي.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'principal.office.urgent@free-mail.example.org', dir: 'ltr', suspicious: true, clue: 'لا يستخدم بريد المدرسة الرسمي، بل عنوانا مجانيا ينتحل صفة الإدارة.' },
      { id: 'h', slot: 'subject', label: 'الموضوع', text: 'مهمة سرية سريعة - لا تخبر أحدا', suspicious: true, clue: 'طلب السرية التامة والعجلة علامة كلاسيكية على الهندسة الاجتماعية.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'أنا في اجتماع ولا أستطيع الاتصال. اشتر 5 بطاقات شحن إلكترونية وصوّر رموزها وأرسلها لي فورا وسأعيد لك المبلغ غدا.', suspicious: true, clue: 'طلب رموز بطاقات الشحن عبر البريد أسلوب احتيال مالي معروف.' },
    ],
  },
  // 10 - Legitimate Email (Invoice / Order Confirmation)
  {
    id: 'ph-10',
    channel: 'email',
    title: 'تأكيد طلب كتاب من متجر السندباد',
    isPhish: false,
    summary: 'رسالة سليمة: تؤكد طلبا حقيقيا قمت به، مع رقم طلب محدد ودون مرفقات تنفيذية أو طلب كلمة مرور.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'orders@sindbad-books.example.com', dir: 'ltr', suspicious: false, clue: 'نطاق المتجر الرسمي الصحيح.' },
      { id: 'h', slot: 'subject', label: 'الموضوع', text: 'تأكيد الطلب رقم #SB-4418', suspicious: false, clue: 'يتضمن رقم طلب واضحا ومحددا.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'شكرا لك يا سلمى. تم استلام طلبك لكتاب «أساسيات قواعد البيانات». يمكنك متابعة حالة الطلب من حسابك على موقعنا.', suspicious: false, clue: 'محتوى طبيعي يخاطب المستخدم بالاسم ولا يطلب إدخال بطاقة أو كلمة مرور عبر البريد.' },
      { id: 'l', slot: 'link', label: 'الرابط', text: 'https://sindbad-books.example.com/orders/SB-4418', dir: 'ltr', suspicious: false, clue: 'رابط HTTPS على نفس النطاق الرسمي للمتجر.' },
    ],
  },
  // 11 - Phish Email (Malicious Attachment)
  {
    id: 'ph-11',
    channel: 'email',
    title: 'فاتورة مرفقة بملف تنفيذي مزدوج الامتداد',
    isPhish: true,
    summary: 'بريد ببرمجية خبيثة محتملة: مرفق بامتداد مزدوج .pdf.exe يهدف لتشغيل برنامج ضار.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'billing@invoices-desk.example.net', dir: 'ltr', suspicious: true, clue: 'مرسل غير معروف لا تتعامل معه.' },
      { id: 'h', slot: 'subject', label: 'الموضوع', text: 'فاتورة مستحقة متأخرة رقم 99210', suspicious: true, clue: 'إثارة القلق بفاتورة متأخرة لم تطلبها لدفعك إلى فتح المرفق.' },
      { id: 'b', slot: 'body', label: 'المرفق', text: 'Invoice_99210.pdf.exe (ملف قابل للتنفيذ)', dir: 'ltr', suspicious: true, clue: 'الامتداد الحقيقي هو .exe وليس .pdf؛ الملفات التنفيذية في البريد خطر أمني كبير.' },
      { id: 'f', slot: 'footer', label: 'التعليمات', text: 'إذا أظهر الحاسوب تحذيرا أمنيا فاضغط «تشغيل على أي حال» لعرض الفاتورة.', suspicious: true, clue: 'الطلب بتجاهل تحذيرات الحماية علامة مؤكدة على ملف خبيث.' },
    ],
  },
  // 12 - Legitimate Email (Password Change Notice)
  {
    id: 'ph-12',
    channel: 'email',
    title: 'إشعار أمني بعد تغييرك لكلمة المرور',
    isPhish: false,
    summary: 'إشعار أمني سليم: يعلمك بإجراء قمت به فعليا ويوجهك لصفحة الأمان الرسمية إن لم تكن أنت.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'security@madari.example.com', dir: 'ltr', suspicious: false, clue: 'مرسل من النطاق الرسمي لمنصة مداري.' },
      { id: 'h', slot: 'subject', label: 'الموضوع', text: 'تم تحديث كلمة مرور حسابك بنجاح', suspicious: false, clue: 'إشعار معلوماتي هادئ يتطابق مع تغيير أجريته قبل دقائق.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'تم تغيير كلمة مرور حسابك اليوم الساعة 10:15 صباحا. إذا قمت بهذا الإجراء فلا يلزمك فعل شيء. وإذا لم تقم به فافتح إعدادات الأمان في موقعنا.', suspicious: false, clue: 'لا يطلب منك إرسال كلمة المرور ولا يضغط عليك بمهلة وهمية.' },
      { id: 'l', slot: 'link', label: 'الرابط', text: 'https://madari.example.com/settings/security', dir: 'ltr', suspicious: false, clue: 'رابط HTTPS على النطاق الرسمي الصحيح.' },
    ],
  },
  // 13 - Phish Login Page (Lookalike Domain / Typosquatting)
  {
    id: 'ph-13',
    channel: 'login',
    title: 'نطاق مشابه بحرف مبدّل (Typosquatting)',
    isPhish: true,
    summary: 'صفحة تصيّد بنطاق مضلل: استبدل حرف i بالرقم 1 في اسم المنصة (madar1 بدل madari).',
    parts: [
      { id: 'l', slot: 'link', label: 'شريط العنوان', text: 'https://madar1.example.com/login', dir: 'ltr', suspicious: true, clue: 'انتبه للرقم 1 بدل الحرف i في madar1! وجود HTTPS لا يعني أن الموقع أصلي، بل يعني فقط أن الاتصال مشفر.' },
      { id: 'h', slot: 'subject', label: 'العنوان', text: 'منصة مداري - سجّل الدخول لعرض علاماتك', suspicious: false, clue: 'النص يبدو عاديا؛ الخدعة كلها في عنوان الموقع.' },
      { id: 'b', slot: 'body', label: 'التنبيه', text: 'انتهت جلستك؛ أعد إدخال بريدك وكلمة المرور فورا.', suspicious: false, clue: 'التنبيه شائع في المواقع الحقيقية أيضا، لكن يجب التحقق من العنوان أولا.' },
    ],
  },
  // 14 - Legitimate SMS (Appointment Reminder)
  {
    id: 'ph-14',
    channel: 'sms',
    title: 'تذكير موعد عيادة الأسنان',
    isPhish: false,
    summary: 'رسالة تذكير سليمة: تحتوي على تفاصيل موعد حقيقي دون روابط مشبوهة أو طلب بيانات.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'AlAmalClinic', dir: 'ltr', suspicious: false, clue: 'العيادة التي حجزت فيها موعدك مسبقا.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'تذكير بموعدك غدا الأربعاء الساعة 4:00 عصرا في عيادة الأمل. للتأجيل يرجى الاتصال برقم الاستقبال المسجل على بطاقة الموعد.', suspicious: false, clue: 'لا تحتوي على أي روابط أو طلب دفع أو بيانات شخصية.' },
    ],
  },
  // 15 - Phish Social Message (Compromised Friend Account)
  {
    id: 'ph-15',
    channel: 'social',
    title: 'رسالة غريبة من حساب صديق',
    isPhish: true,
    summary: 'احتيال عبر حساب صديق مخترق: يرسل رابط تصويت غريبا يطلب تسجيل الدخول بحسابك.',
    parts: [
      { id: 's', slot: 'sender', label: 'الحساب', text: 'حساب زميلك (أسلوب مختلف عن المعتاد)', suspicious: true, clue: 'حتى لو جاءت الرسالة من حساب صديق، قد يكون حسابه مخترقا إذا كان الطلب غير معتاد.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'صوّت لي في مسابقة التصميم بسرعة! سيطلب منك الموقع تسجيل الدخول بحسابك الشخصي لتأكيد التصويت.', suspicious: true, clue: 'مواقع التصويت المشروعة لا تطلب كلمة مرور حسابك الاجتماعي.' },
      { id: 'l', slot: 'link', label: 'الرابط', text: 'https://vote-contest-login.example.net/social-auth', dir: 'ltr', suspicious: true, clue: 'رابط خارجي يجمع كلمات مرور حسابات التواصل.' },
    ],
  },
  // 16 - Legitimate Email (2FA Setup Guide)
  {
    id: 'ph-16',
    channel: 'email',
    title: 'تعميم تقني من مسؤول المختبر',
    isPhish: false,
    summary: 'تعميم سليم: يشجع على تفعيل التحقق بخطوتين عبر إعدادات الحساب دون روابط خارجية.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'it-support@nahda-school.example.edu', dir: 'ltr', suspicious: false, clue: 'عنوان الدعم الفني الرسمي للمدرسة.' },
      { id: 'h', slot: 'subject', label: 'الموضوع', text: 'إرشادات تفعيل التحقق بخطوتين لحسابات الطلبة', suspicious: false, clue: 'موضوع توعوي واضح.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'نوصي جميع الطلبة بتفعيل التحقق بخطوتين من قائمة الإعدادات داخل بوابة المدرسة في الحصة القادمة. لن يطلب منك الدعم الفني كلمة مرورك أبدا.', suspicious: false, clue: 'إرشاد أمني سليم دون روابط غريبة أو طلب بيانات.' },
    ],
  },
  // 17 - Phish SMS (Fake Tech Support)
  {
    id: 'ph-17',
    channel: 'sms',
    title: 'تحذير فيروس وهمي على الهاتف',
    isPhish: true,
    summary: 'رسالة تخويف (Scareware): تدّعي وجود فيروسات لتدفعك لتثبيت تطبيق ضار.',
    parts: [
      { id: 's', slot: 'sender', label: 'المرسل', text: 'SYS-ALERT-911', dir: 'ltr', suspicious: true, clue: 'اسم مرسل مفتعل يهدف لإثارة الذعر.' },
      { id: 'b', slot: 'body', label: 'النص', text: 'تحذير خطير: تم اكتشاف 4 فيروسات في هاتفك وستُمسح صورك بعد 3 دقائق! نزّل أداة التنظيف فورا.', suspicious: true, clue: 'الرسائل النصية لا تستطيع فحص هاتفك، والعد التنازلي الوهمي أسلوب ترهيب.' },
      { id: 'l', slot: 'link', label: 'الرابط', text: 'https://clean-phone-apk.example.org/download.apk', dir: 'ltr', suspicious: true, clue: 'رابط مباشر لتنزيل ملف تطبيق من خارج المتجر الرسمي.' },
    ],
  },
  // 18 - Legitimate Login Page (OAuth / Standard)
  {
    id: 'ph-18',
    channel: 'login',
    title: 'بوابة التسجيل في مسابقة البرمجة',
    isPhish: false,
    summary: 'صفحة سليمة: تستخدم نطاق المؤسسة المنظمة وبروتوكول HTTPS وتطلب بيانات التسجيل المتوقعة فقط.',
    parts: [
      { id: 'l', slot: 'link', label: 'شريط العنوان', text: 'https://olympiad.madari.example.edu/register', dir: 'ltr', suspicious: false, clue: 'نطاق فرعي رسمي (olympiad) تحت النطاق التعليمي المعتمد madari.example.edu مع HTTPS.' },
      { id: 'h', slot: 'subject', label: 'العنوان', text: 'تسجيل الفرق في مسابقة البرمجة الطلابية', suspicious: false, clue: 'متطابق مع عنوان الصفحة والهدف.' },
      { id: 'b', slot: 'body', label: 'الحقول المطلوبة', text: 'اسم الفريق + اسم المدرسة + البريد المدرسي لقائد الفريق', suspicious: false, clue: 'حقول منطقية للتسجيل ولا تطلب كلمات مرور حسابات أخرى أو بيانات مصرفية.' },
    ],
  },
];

// ============================================================
// Link Anatomy Trainer (10 URL drills)
// ============================================================

export interface UrlSegment {
  id: string;
  text: string;
  role: 'scheme' | 'userinfo' | 'subdomain' | 'domain' | 'port' | 'path' | 'query';
  roleLabel: string;
  isRealDomain: boolean;
}

export interface UrlDrill {
  id: string;
  prompt: string;
  fullUrl: string;
  segments: UrlSegment[];
  explanation: string;
}

export const URL_DRILLS: readonly UrlDrill[] = [
  {
    id: 'u1',
    prompt: 'أي جزء يمثل النطاق الحقيقي (المالك الفعلي للموقع)؟',
    fullUrl: 'https://bank.example.com/login',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'bank.', role: 'subdomain', roleLabel: 'نطاق فرعي', isRealDomain: false },
      { id: 'c', text: 'example.com', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'd', text: '/login', role: 'path', roleLabel: 'المسار', isRealDomain: false },
    ],
    explanation: 'النطاق الحقيقي هو الجزء الواقع مباشرة قبل أول شرطة مائلة (/)، وهو هنا example.com، أما bank فنطاق فرعي تابع له.',
  },
  {
    id: 'u2',
    prompt: 'تظاهر المهاجم بوجود اسم البنك في البداية. أين النطاق الحقيقي؟',
    fullUrl: 'https://horizon-bank.com.verify-user.example.net/reset',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'horizon-bank.com.', role: 'subdomain', roleLabel: 'نطاق فرعي مضلل', isRealDomain: false },
      { id: 'c', text: 'verify-user.', role: 'subdomain', roleLabel: 'نطاق فرعي', isRealDomain: false },
      { id: 'd', text: 'example.net', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'e', text: '/reset', role: 'path', roleLabel: 'المسار', isRealDomain: false },
    ],
    explanation: 'كل ما قبل آخر جزأين قبل الشرطة المائلة (/) مجرد نطاقات فرعية يمكن للمهاجم كتابة أي اسم فيها. المالك الفعلي هو example.net.',
  },
  {
    id: 'u3',
    prompt: 'انتبه لرمز @ داخل الرابط! ما النطاق الذي سيتصل به المتصفح فعليا؟',
    fullUrl: 'https://school.example.edu@fake-portal.example.org/signin',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'school.example.edu@', role: 'userinfo', roleLabel: 'معلومات مستخدم مضللة', isRealDomain: false },
      { id: 'c', text: 'fake-portal.', role: 'subdomain', roleLabel: 'نطاق فرعي', isRealDomain: false },
      { id: 'd', text: 'example.org', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'e', text: '/signin', role: 'path', roleLabel: 'المسار', isRealDomain: false },
    ],
    explanation: 'في بنية الروابط، كل ما يسبق علامة @ يُعامل كاسم مستخدم، بينما يتصل المتصفح فعليا بالمضيف بعد @ وهو fake-portal.example.org (نطاقه الحقيقي example.org).',
  },
  {
    id: 'u4',
    prompt: 'الرابط يحتوي على معاملات استعلام (?). حدّد النطاق الحقيقي.',
    fullUrl: 'https://portal.example.edu/grades?redirect=https://other.example.net',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'portal.', role: 'subdomain', roleLabel: 'نطاق فرعي', isRealDomain: false },
      { id: 'c', text: 'example.edu', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'd', text: '/grades', role: 'path', roleLabel: 'المسار', isRealDomain: false },
      { id: 'e', text: '?redirect=https://other.example.net', role: 'query', roleLabel: 'معاملات استعلام', isRealDomain: false },
    ],
    explanation: 'ما بعد علامة الاستفهام (?) هو معاملات تُرسل للصفحة. الخادم الذي يفتح أولا هو portal.example.edu، ونطاقه الحقيقي example.edu.',
  },
  {
    id: 'u5',
    prompt: 'لاحظ الواصلات (-) مقابل النقاط (.). أين النطاق الحقيقي؟',
    fullUrl: 'http://madari-school-login.example.org/account/verify',
    segments: [
      { id: 'a', text: 'http://', role: 'scheme', roleLabel: 'بروتوكول غير مشفر', isRealDomain: false },
      { id: 'b', text: 'madari-school-login.', role: 'subdomain', roleLabel: 'نطاق فرعي بواصلات', isRealDomain: false },
      { id: 'c', text: 'example.org', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'd', text: '/account/verify', role: 'path', roleLabel: 'المسار', isRealDomain: false },
    ],
    explanation: 'وجود كلمات مثل school و login مفصولة بواصلات لا يجعل الموقع رسميا؛ النطاق المسجل هو example.org فقط.',
  },
  {
    id: 'u6',
    prompt: 'المسار يحتوي على اسم موقع آخر. أي جزء هو النطاق الحقيقي؟',
    fullUrl: 'https://files.example.net/sindbad.example.com/invoice.pdf',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'files.', role: 'subdomain', roleLabel: 'نطاق فرعي', isRealDomain: false },
      { id: 'c', text: 'example.net', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'd', text: '/sindbad.example.com/invoice.pdf', role: 'path', roleLabel: 'المسار واسم المجلد', isRealDomain: false },
    ],
    explanation: 'أي شيء يأتي بعد أول شرطة مائلة (/) هو مجرد اسم مجلد أو صفحة على الخادم؛ لذا النطاق الحقيقي هو example.net.',
  },
  {
    id: 'u7',
    prompt: 'يظهر رقم منفذ (:8443) في العنوان. حدّد النطاق الحقيقي.',
    fullUrl: 'https://lab.example.edu:8443/dashboard',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'lab.', role: 'subdomain', roleLabel: 'نطاق فرعي', isRealDomain: false },
      { id: 'c', text: 'example.edu', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'd', text: ':8443', role: 'port', roleLabel: 'رقم المنفذ', isRealDomain: false },
      { id: 'e', text: '/dashboard', role: 'path', roleLabel: 'المسار', isRealDomain: false },
    ],
    explanation: 'الرقم بعد النقطتين (:8443) هو رقم المنفذ (Port)، بينما النطاق الحقيقي يسبقه مباشرة وهو example.edu.',
  },
  {
    id: 'u8',
    prompt: 'سلسلة طويلة من النقاط قبل المسار. أين يقف النطاق الحقيقي؟',
    fullUrl: 'https://secure.update.account.example.com/profile',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'secure.update.account.', role: 'subdomain', roleLabel: 'نطاقات فرعية متداخلة', isRealDomain: false },
      { id: 'c', text: 'example.com', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'd', text: '/profile', role: 'path', roleLabel: 'المسار', isRealDomain: false },
    ],
    explanation: 'مهما تعددت النقاط قبل المسار، اقرأ من عند أول شرطة مائلة (/) إلى اليسار خطوتين: هنا example.com هو النطاق الحقيقي.',
  },
  {
    id: 'u9',
    prompt: 'رابط يحتوي على علامة استعلام دون شرطة مائلة قبلها. أين النطاق الحقيقي؟',
    fullUrl: 'https://support.example.org?next=bank.example.com',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'support.', role: 'subdomain', roleLabel: 'نطاق فرعي', isRealDomain: false },
      { id: 'c', text: 'example.org', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'd', text: '?next=bank.example.com', role: 'query', roleLabel: 'معاملات استعلام', isRealDomain: false },
    ],
    explanation: 'تنتهي منطقة اسم المضيف عند أول (/) أو (?) أو (#). لذلك النطاق الحقيقي هو example.org وليس ما بعد علامة الاستفهام.',
  },
  {
    id: 'u10',
    prompt: 'نطاق مركب بدون نطاق فرعي. حدّد النطاق الحقيقي.',
    fullUrl: 'https://example.com/courses/btec-cyber?unit=11',
    segments: [
      { id: 'a', text: 'https://', role: 'scheme', roleLabel: 'البروتوكول', isRealDomain: false },
      { id: 'b', text: 'example.com', role: 'domain', roleLabel: 'النطاق الحقيقي', isRealDomain: true },
      { id: 'c', text: '/courses/btec-cyber', role: 'path', roleLabel: 'المسار', isRealDomain: false },
      { id: 'd', text: '?unit=11', role: 'query', roleLabel: 'معاملات استعلام', isRealDomain: false },
    ],
    explanation: 'لا يوجد نطاق فرعي هنا؛ المضيف بالكامل هو النطاق الحقيقي example.com.',
  },
];
