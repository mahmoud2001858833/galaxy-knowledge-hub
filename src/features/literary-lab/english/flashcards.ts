/**
 * Pure vocabulary dataset (10 topics × 12 words = 120 cards) and Leitner spaced-repetition engine.
 * No React imports, no @/ imports.
 */

export type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'adverb';
export type LeitnerBox = 1 | 2 | 3 | 4 | 5;

export interface VocabTopic {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
}

export interface Flashcard {
  id: string;
  topicId: string;
  word: string;
  pos: PartOfSpeech;
  ar: string;
  example: string;
  exampleAr: string;
}

export interface CardProgress {
  box: LeitnerBox;
  dueDate: string; // YYYY-MM-DD
  reviews: number;
  correct: number;
}

export type LeitnerState = Record<string, CardProgress>;

export const FLASHCARDS_STORAGE_KEY = 'afaq-en-cards';

export const POS_AR: Record<PartOfSpeech, string> = {
  noun: 'اسم',
  verb: 'فعل',
  adjective: 'صفة',
  adverb: 'ظرف',
};

export const LEITNER_INTERVALS: Record<LeitnerBox, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 16,
};

export const TOPICS: readonly VocabTopic[] = [
  { id: 'school', titleAr: 'المدرسة والتعليم', titleEn: 'School & Education', descriptionAr: 'مفردات الصف والامتحانات والدراسة اليومية' },
  { id: 'family', titleAr: 'العائلة والمنزل', titleEn: 'Family & Home', descriptionAr: 'العلاقات الأسرية وتفاصيل البيت والحياة المنزلية' },
  { id: 'food', titleAr: 'الطعام والتغذية', titleEn: 'Food & Nutrition', descriptionAr: 'المكونات والوجبات والعادات الغذائية الصحية' },
  { id: 'nature', titleAr: 'الطبيعة والبيئة', titleEn: 'Nature & Environment', descriptionAr: 'المناخ والموارد الطبيعية وحماية البيئة' },
  { id: 'travel', titleAr: 'السفر والمواصلات', titleEn: 'Travel & Transport', descriptionAr: 'التنقل والرحلات والسياحة والاتجاهات' },
  { id: 'health', titleAr: 'الصحة والطب', titleEn: 'Health & Medicine', descriptionAr: 'العناية بالجسم والأعراض والعلاج والوقاية' },
  { id: 'tech', titleAr: 'التقنية والعلوم', titleEn: 'Technology & Science', descriptionAr: 'الحواسيب والابتكار والبحث العلمي' },
  { id: 'work', titleAr: 'المهن والعمل', titleEn: 'Jobs & Work', descriptionAr: 'الوظائف والمهارات المهنية وبيئة العمل' },
  { id: 'culture', titleAr: 'الثقافة والهوايات', titleEn: 'Culture & Hobbies', descriptionAr: 'الفنون والتراث والقراءة والأنشطة الترفيهية' },
  { id: 'daily', titleAr: 'الحياة اليومية والقيم', titleEn: 'Daily Life & Values', descriptionAr: 'السلوك اليومي والأخلاق والتواصل الاجتماعي' },
];

type RawCard = [word: string, pos: PartOfSpeech, ar: string, example: string, exampleAr: string];

const RAW_BY_TOPIC: Record<string, RawCard[]> = {
  school: [
    ['assignment', 'noun', 'واجب منزلي / مهمة دراسية', 'We submitted our history assignment before the deadline.', 'سلّمنا واجب التاريخ قبل الموعد النهائي.'],
    ['curriculum', 'noun', 'منهاج دراسي', 'The new curriculum includes practical science lessons.', 'يتضمن المنهاج الجديد دروساً علمية تطبيقية.'],
    ['library', 'noun', 'مكتبة', 'She borrows two novels from the school library every week.', 'تستعير روايتين من مكتبة المدرسة كل أسبوع.'],
    ['certificate', 'noun', 'شهادة', 'He received a certificate for winning the reading contest.', 'حصل على شهادة لفوزه في مسابقة القراءة.'],
    ['memorize', 'verb', 'يحفظ عن ظهر قلب', 'Try to understand the rule before you memorize the words.', 'حاول فهم القاعدة قبل أن تحفظ الكلمات.'],
    ['revise', 'verb', 'يراجع', 'Students revise their notes carefully before final exams.', 'يراجع الطلبة ملاحظاتهم بعناية قبل الامتحانات النهائية.'],
    ['explain', 'verb', 'يشرح', 'Our teacher can explain difficult math problems clearly.', 'يستطيع معلمنا شرح مسائل الرياضيات الصعبة بوضوح.'],
    ['attend', 'verb', 'يحضر', 'All ninth-grade students attend the morning assembly.', 'يحضر جميع طلبة الصف التاسع الطابور الصباحي.'],
    ['diligent', 'adjective', 'مجتهد', 'A diligent student asks questions whenever something is unclear.', 'الطالب المجتهد يسأل كلما كان هناك أمر غير واضح.'],
    ['accurate', 'adjective', 'دقيق', 'Make sure your measurements in the lab are accurate.', 'تأكد من أن قياساتك في المختبر دقيقة.'],
    ['fluently', 'adverb', 'بطلاقة', 'After years of practice, she speaks English fluently.', 'بعد سنوات من التمرين، تتحدث الإنجليزية بطلاقة.'],
    ['carefully', 'adverb', 'بعناية', 'Read every question carefully before choosing an answer.', 'اقرأ كل سؤال بعناية قبل اختيار الإجابة.'],
  ],
  family: [
    ['relative', 'noun', 'قريب (من العائلة)', 'Every Eid, we visit every relative in our neighborhood.', 'في كل عيد نزور أقاربنا في الحي.'],
    ['neighbor', 'noun', 'جار', 'Our friendly neighbor shared fresh olives from his garden.', 'شاركنا جارنا اللطيف زيتوناً طازجاً من حديقته.'],
    ['balcony', 'noun', 'شرفة', 'We drink mint tea on the balcony in the evening.', 'نشرب الشاي بالنعناع على الشرفة في المساء.'],
    ['furniture', 'noun', 'أثاث', 'They rearranged the living room furniture before the guests arrived.', 'أعادوا ترتيب أثاث غرفة المعيشة قبل وصول الضيوف.'],
    ['chore', 'noun', 'عمل منزلي', 'Washing the dishes is my daily chore after dinner.', 'غسل الأطباق هو عملي المنزلي اليومي بعد العشاء.'],
    ['gather', 'verb', 'يجتمع', "The whole family will gather at our grandparents' house on Friday.", 'ستجتمع العائلة كلها في بيت الأجداد يوم الجمعة.'],
    ['support', 'verb', 'يدعم / يساند', 'Parents always support their children during exam season.', 'يساند الآباء أبناءهم دائماً خلال موسم الامتحانات.'],
    ['decorate', 'verb', 'يزيّن', 'The children helped decorate the house with lanterns.', 'ساعد الأطفال في تزيين البيت بالفوانيس.'],
    ['cozy', 'adjective', 'دافئ ومريح', 'The small reading corner feels very cozy in winter.', 'تبدو زاوية القراءة الصغيرة دافئة ومريحة جداً في الشتاء.'],
    ['spacious', 'adjective', 'واسع / فسيح', 'Their new kitchen is bright and spacious.', 'مطبخهم الجديد مشرق وواسع.'],
    ['elderly', 'adjective', 'مسنّ / كبير السن', 'We offered our seats to the elderly couple on the bus.', 'قدّمنا مقاعدنا للزوجين المسنّين في الحافلة.'],
    ['together', 'adverb', 'معاً', 'My brother and I study together every afternoon.', 'أدرس أنا وأخي معاً كل عصر.'],
  ],
  food: [
    ['ingredient', 'noun', 'مكوّن غذائي', 'Olive oil is an essential ingredient in Jordanian cooking.', 'زيت الزيتون مكوّن أساسي في المطبخ الأردني.'],
    ['recipe', 'noun', 'وصفة طعام', 'My grandmother taught me her traditional soup recipe.', 'علّمتني جدتي وصفة الشوربة التقليدية الخاصة بها.'],
    ['nutrition', 'noun', 'تغذية', 'Good nutrition helps students stay focused at school.', 'تساعد التغذية الجيدة الطلبة على التركيز في المدرسة.'],
    ['harvest', 'noun', 'حصاد / محصول', 'Farmers celebrate a rich olive harvest in October.', 'يحتفل المزارعون بحصاد وفير للزيتون في شهر تشرين الأول.'],
    ['appetite', 'noun', 'شهية', 'A long walk in the fresh air gives you a good appetite.', 'المشي الطويل في الهواء الطلق يمنحك شهية جيدة.'],
    ['prepare', 'verb', 'يحضر / يجهز', 'We prepare healthy sandwiches for our school trip.', 'نحضر شطائر صحية لرحلتنا المدرسية.'],
    ['bake', 'verb', 'يخبز', 'The bakery starts to bake warm bread at dawn.', 'يبدأ المخبز بخبز الخبز الدافئ عند الفجر.'],
    ['taste', 'verb', 'يتذوق', 'You should taste this homemade pomegranate juice.', 'ينبغي أن تتذوق عصير الرمان المنزلي هذا.'],
    ['fresh', 'adjective', 'طازج', 'Fresh vegetables provide important vitamins every day.', 'توفر الخضروات الطازجة فيتامينات مهمة كل يوم.'],
    ['delicious', 'adjective', 'لذيذ', 'The roasted almonds smelled delicious in the kitchen.', 'كانت رائحة اللوز المحمّص لذيذة في المطبخ.'],
    ['balanced', 'adjective', 'متوازن', 'A balanced breakfast includes protein, fruit, and whole grains.', 'يتضمن الإفطار المتوازن البروتين والفواكه والحبوب الكاملة.'],
    ['nutritious', 'adjective', 'مغذٍّ', 'Lentil soup is warm, affordable, and very nutritious.', 'شوربة العدس دافئة وميسورة التكلفة ومغذّية جداً.'],
  ],
  nature: [
    ['climate', 'noun', 'مناخ', 'Jordan has a Mediterranean climate in the highlands.', 'يتمتع الأردن بمناخ متوسطي في المرتفعات.'],
    ['valley', 'noun', 'وادٍ', 'The Jordan Valley is famous for its fertile farmland.', 'يشتهر غور الأردن بأراضيه الزراعية الخصبة.'],
    ['drought', 'noun', 'جفاف', 'Saving water is vital during years of drought.', 'توفير المياه ضروري جداً في سنوات الجفاف.'],
    ['wildlife', 'noun', 'الحياة البرية', 'Dana Biosphere Reserve protects diverse wildlife.', 'تحمي محمية ضانا للمحيط الحيوي حياة برية متنوعة.'],
    ['resource', 'noun', 'مورد', 'Clean water is our most precious natural resource.', 'المياه النظيفة هي أثمن مورد طبيعي لدينا.'],
    ['conserve', 'verb', 'يحافظ على', 'We must conserve energy by turning off unused lights.', 'يجب أن نحافظ على الطاقة بإطفاء الأنوار غير المستخدمة.'],
    ['recycle', 'verb', 'يعيد التدوير', 'Our school club collects paper and plastic to recycle.', 'يجمع نادينا المدرسي الورق والبلاستيك لإعادة تدويرها.'],
    ['bloom', 'verb', 'يزهر', 'Wild black irises bloom across the hills in spring.', 'تزهر السوسنة السوداء البرية على التلال في الربيع.'],
    ['renewable', 'adjective', 'متجدد', 'Solar power is a clean and renewable source of energy.', 'الطاقة الشمسية مصدر نظيف ومتجدد للطاقة.'],
    ['fertile', 'adjective', 'خصب', 'Rich soil makes the northern plains very fertile.', 'التربة الغنية تجعل السهول الشمالية خصبة جداً.'],
    ['fragile', 'adjective', 'هشّ / سريع التأثر', 'Coral reefs in Aqaba form a fragile marine ecosystem.', 'تشكّل الشعاب المرجانية في العقبة نظاماً بيئياً بحرياً هشاً.'],
    ['naturally', 'adverb', 'بطريقة طبيعية', 'These herbs grow naturally in the mountain areas.', 'تنمو هذه الأعشاب بطريقة طبيعية في المناطق الجبلية.'],
  ],
  travel: [
    ['destination', 'noun', 'وجهة سفر', 'Petra is a world-famous destination in southern Jordan.', 'البتراء وجهة عالمية مشهورة في جنوب الأردن.'],
    ['luggage', 'noun', 'أمتعة السفر', 'Please keep your luggage close to you at the station.', 'يرجى إبقاء أمتعتك قريبة منك في المحطة.'],
    ['passport', 'noun', 'جواز سفر', 'Check the expiry date on your passport before booking a flight.', 'تحقّق من تاريخ انتهاء جواز سفرك قبل حجز الرحلة.'],
    ['itinerary', 'noun', 'برنامج الرحلة', 'Our itinerary includes Jerash, Ajloun, and Umm Qais.', 'يشمل برنامج رحلتنا جرش وعجلون وأم قيس.'],
    ['passenger', 'noun', 'مسافر / راكب', 'Every passenger must fasten their seatbelt before takeoff.', 'يجب على كل راكب ربط حزام الأمان قبل الإقلاع.'],
    ['depart', 'verb', 'يغادر', 'The morning bus will depart from the central terminal at seven.', 'ستغادر حافلة الصباح من المحطة المركزية عند السابعة.'],
    ['explore', 'verb', 'يستكشف', 'Visitors love to explore the narrow canyon of Wadi Rum.', 'يحب الزوار استكشاف الأودية الضيقة في وادي رم.'],
    ['navigate', 'verb', 'يستدل على الطريق / يتنقل', 'Hikers use a map and compass to navigate the trail.', 'يستخدم المتنزهون الخريطة والبوصلة للاستدلال على المسار.'],
    ['scenic', 'adjective', 'خلّاب / ذو مناظر جميلة', "The King's Highway offers a scenic route through the mountains.", 'يوفر الطريق الملوكي مساراً خلّاباً عبر الجبال.'],
    ['crowded', 'adjective', 'مزدحم', 'The old market becomes crowded on Thursday evenings.', 'يصبح السوق القديم مزدحماً في أمسيات الخميس.'],
    ['abroad', 'adverb', 'في الخارج (خارج البلاد)', 'Her older sister won a scholarship to study abroad.', 'فازت أختها الكبرى بمنحة للدراسة في الخارج.'],
    ['safely', 'adverb', 'بأمان', 'The flight landed safely despite the strong wind.', 'هبطت الرحلة بأمان رغم الرياح القوية.'],
  ],
  health: [
    ['symptom', 'noun', 'عرَض مرضي', 'A mild fever is a common symptom of the seasonal flu.', 'الحمى الخفيفة عرَض شائع للإنفلونزا الموسمية.'],
    ['medicine', 'noun', 'دواء / طب', 'Take the medicine only as the doctor prescribed.', 'تناول الدواء فقط كما وصفه الطبيب.'],
    ['immunity', 'noun', 'مناعة', "Adequate sleep strengthens the body's immunity.", 'النوم الكافي يقوّي مناعة الجسم.'],
    ['checkup', 'noun', 'فحص طبي دوري', 'An annual dental checkup prevents painful cavities.', 'الفحص السنوي للأسنان يمنع التسوّس المؤلم.'],
    ['posture', 'noun', 'وضعية الجسم', 'Sitting with good posture protects your back while studying.', 'الجلوس بوضعية سليمة يحمي ظهرك أثناء الدراسة.'],
    ['recover', 'verb', 'يتعافى', 'Drink plenty of water to recover quickly from a cold.', 'اشرب الكثير من الماء لتتعافى سريعاً من نزلة البرد.'],
    ['prevent', 'verb', 'يقي / يمنع', 'Washing your hands regularly helps prevent infections.', 'غسل يديك بانتظام يساعد على الوقاية من العدوى.'],
    ['exercise', 'verb', 'يتمرن رياضياً', 'Try to exercise for at least thirty minutes a day.', 'حاول أن تتمرن لمدة ثلاثين دقيقة على الأقل يومياً.'],
    ['hydrated', 'adjective', 'مرطّب الجسم (غير مصاب بالجفاف)', 'Athletes drink water often to stay hydrated in summer.', 'يشرب الرياضيون الماء باستمرار للحفاظ على ترطيب أجسامهم صيفاً.'],
    ['energetic', 'adjective', 'نشيط / مفعم بالحيوية', 'A brisk morning walk makes me feel energetic all day.', 'المشي الصباحي السريع يجعلني أشعر بالنشاط طوال اليوم.'],
    ['urgent', 'adjective', 'عاجل / طارئ', 'Call emergency services if someone needs urgent medical help.', 'اتصل بالإسعاف إذا احتاج أحد إلى مساعدة طبية عاجلة.'],
    ['regularly', 'adverb', 'بانتظام', 'She stretches regularly after playing basketball.', 'تقوم بتمارين الإطالة بانتظام بعد لعب كرة السلة.'],
  ],
  tech: [
    ['algorithm', 'noun', 'خوارزمية', 'A search engine uses an algorithm to rank useful results.', 'يستخدم محرك البحث خوارزمية لترتيب النتائج المفيدة.'],
    ['device', 'noun', 'جهاز', 'Keep your electronic device charged before the online lesson.', 'أبقِ جهازك الإلكتروني مشحوناً قبل الدرس عبر الإنترنت.'],
    ['experiment', 'noun', 'تجربة علمية', 'The chemistry experiment showed how salt dissolves in water.', 'أظهرت تجربة الكيمياء كيف يذوب الملح في الماء.'],
    ['satellite', 'noun', 'قمر صناعي', 'Weather forecasts rely on images from a weather satellite.', 'تعتمد النشرات الجوية على صور من قمر صناعي للطقس.'],
    ['password', 'noun', 'كلمة مرور', 'Choose a strong password and never share it with strangers.', 'اختر كلمة مرور قوية ولا تشاركها مع الغرباء أبداً.'],
    ['invent', 'verb', 'يخترع', 'Engineers work together to invent cleaner battery systems.', 'يعمل المهندسون معاً لاختراع أنظمة بطاريات أنظف.'],
    ['analyze', 'verb', 'يحلل', 'Scientists analyze data carefully before publishing a report.', 'يحلل العلماء البيانات بعناية قبل نشر التقرير.'],
    ['connect', 'verb', 'يتصل / يربط', 'Fiber cables connect cities with high-speed internet.', 'تربط كابلات الألياف الضوئية المدن بإنترنت عالي السرعة.'],
    ['digital', 'adjective', 'رقمي', 'Digital textbooks make it easier to search for definitions.', 'تجعل الكتب الرقمية البحث عن التعريفات أسهل.'],
    ['efficient', 'adjective', 'فعّال / كفؤ', 'Modern LED lamps are much more efficient than old bulbs.', 'مصابيح LED الحديثة أكثر كفاءة بكثير من المصابيح القديمة.'],
    ['portable', 'adjective', 'محمول', 'A portable solar charger is handy during camping trips.', 'الشاحن الشمسي المحمول مفيد أثناء رحلات التخييم.'],
    ['instantly', 'adverb', 'فوراً / في الحال', 'The translation tool displays the meaning almost instantly.', 'تعرض أداة الترجمة المعنى بشكل فوري تقريباً.'],
  ],
  work: [
    ['profession', 'noun', 'مهنة', 'Teaching is a noble profession that shapes the future.', 'التعليم مهنة نبيلة تصنع المستقبل.'],
    ['architect', 'noun', 'مهندس معماري', 'The architect designed a school with plenty of natural light.', 'صمّم المهندس المعماري مدرسة مليئة بالإضاءة الطبيعية.'],
    ['interview', 'noun', 'مقابلة عمل', 'She prepared thoughtful answers for her job interview.', 'أعدّت إجابات مدروسة لمقابلة عملها.'],
    ['colleague', 'noun', 'زميل عمل', 'He thanked his colleague for helping finish the project on time.', 'شكر زميله على المساعدة في إنهاء المشروع في وقته.'],
    ['salary', 'noun', 'راتب', 'The company offered a fair salary and good training.', 'قدّمت الشركة راتباً عادلاً وتدريباً جيداً.'],
    ['manage', 'verb', 'يدير', 'Good leaders manage both time and people wisely.', 'يدير القادة الجيدون الوقت والأشخاص بحكمة.'],
    ['collaborate', 'verb', 'يتعاون', 'Designers and programmers collaborate to build useful apps.', 'يتعاون المصممون والمبرمجون لبناء تطبيقات مفيدة.'],
    ['achieve', 'verb', 'يحقق / ينجز', 'Clear goals help a team achieve great results.', 'تساعد الأهداف الواضحة الفريق على تحقيق نتائج رائعة.'],
    ['reliable', 'adjective', 'موثوق / يُعتمد عليه', 'Every workplace values a reliable and honest employee.', 'يقدّر كل مكان عمل الموظف الموثوق والأمين.'],
    ['creative', 'adjective', 'مبدع', 'A creative approach solved the design challenge quickly.', 'حلّ الأسلوب المبدع تحدي التصميم بسرعة.'],
    ['ambitious', 'adjective', 'طموح', 'The young entrepreneur launched an ambitious recycling startup.', 'أطلق رائد الأعمال الشاب شركة ناشئة طموحة لإعادة التدوير.'],
    ['professionally', 'adverb', 'باحترافية', 'She handled the customer complaint calmly and professionally.', 'تعاملت مع شكوى العميل بهدوء واحترافية.'],
  ],
  culture: [
    ['heritage', 'noun', 'تراث', 'Traditional embroidery is a treasured part of Jordanian heritage.', 'التطريز التقليدي جزء ثمين من التراث الأردني.'],
    ['museum', 'noun', 'متحف', 'The Jordan Museum displays artifacts from ancient civilizations.', 'يعرض متحف الأردن قطعاً أثرية من الحضارات القديمة.'],
    ['calligraphy', 'noun', 'فن الخط', 'Arabic calligraphy combines geometric balance with artistic flow.', 'يجمع الخط العربي بين التوازن الهندسي والانسيابية الفنية.'],
    ['exhibition', 'noun', 'معرض', 'Our art club organized a student photography exhibition.', 'نظّم نادي الفنون لدينا معرضاً للتصوير الفوتوغرافي للطلبة.'],
    ['biography', 'noun', 'سيرة حياة شخص (يكتبها غيره)', 'I read an inspiring biography of a famous Arab astronomer.', 'قرأت سيرة ملهمة لعالم فلك عربي مشهور.'],
    ['compose', 'verb', 'يؤلف', 'Students compose short poems for the Arabic language festival.', 'يؤلف الطلبة قصائد قصيرة لمهرجان اللغة العربية.'],
    ['preserve', 'verb', 'يصون / يحفظ', 'Historians work hard to preserve old manuscripts.', 'يعمل المؤرخون بجد لصون المخطوطات القديمة.'],
    ['perform', 'verb', 'يؤدّي / يعرض', 'The school choir will perform on Independence Day.', 'ستؤدّي جوقة المدرسة عرضاً في يوم الاستقلال.'],
    ['ancient', 'adjective', 'قديم / عريق', 'The Roman Theater in Amman is an ancient landmark.', 'المدرج الروماني في عمّان معلم عريق.'],
    ['inspiring', 'adjective', 'ملهم', 'Her speech about volunteer work was truly inspiring.', 'كان خطابها عن العمل التطوعي ملهماً حقاً.'],
    ['traditional', 'adjective', 'تقليدي', 'Artisans weave traditional rugs with natural wool.', 'ينسج الحرفيون سجاداً تقليدياً بالصوف الطبيعي.'],
    ['artistically', 'adverb', 'بأسلوب فني', 'The mosaic tiles were arranged artistically on the courtyard wall.', 'رُتبت قطع الفسيفساء بأسلوب فني على جدار الفناء.'],
  ],
  daily: [
    ['gratitude', 'noun', 'امتنان / شكر', 'Expressing gratitude strengthens friendships and family bonds.', 'التعبير عن الامتنان يقوّي الصداقات والروابط الأسرية.'],
    ['patience', 'noun', 'صبر', 'Learning any new language requires patience and steady practice.', 'تعلّم أي لغة جديدة يتطلب الصبر والممارسة المستمرة.'],
    ['responsibility', 'noun', 'مسؤولية', 'Taking responsibility for your choices is a sign of maturity.', 'تحمّل مسؤولية اختياراتك علامة على النضج.'],
    ['hospitality', 'noun', 'كرم الضيافة', 'Jordanian hospitality makes every guest feel welcome.', 'يجعل كرم الضيافة الأردني كل ضيف يشعر بالترحيب.'],
    ['routine', 'noun', 'روتين يومي', 'A consistent morning routine helps you start the day calmly.', 'يساعدك الروتين الصباحي المنتظم على بدء يومك بهدوء.'],
    ['apologize', 'verb', 'يعتذر', 'It takes courage to apologize when you make a mistake.', 'يتطلب الأمر شجاعة للاعتذار عندما تخطئ.'],
    ['encourage', 'verb', 'يشجع', 'True friends encourage each other to keep trying.', 'يشجع الأصدقاء الحقيقيون بعضهم على الاستمرار في المحاولة.'],
    ['volunteer', 'verb', 'يتطوع', 'Many high school students volunteer to plant trees in spring.', 'يتطوع كثير من طلبة الثانوية لزراعة الأشجار في الربيع.'],
    ['polite', 'adjective', 'مهذّب', 'A polite greeting brings a smile to people around you.', 'التحية المهذبة ترسم ابتسامة على وجوه من حولك.'],
    ['honest', 'adjective', 'صادق / أمين', 'People trust an honest friend with their secrets.', 'يثق الناس بالصديق الصادق على أسرارهم.'],
    ['generous', 'adjective', 'كريم', 'Our community organized a generous food drive in Ramadan.', 'نظّم مجتمعنا حملة طعام كريمة في رمضان.'],
    ['punctually', 'adverb', 'في الموعد تماماً', 'The school bus arrives punctually at seven fifteen.', 'تصل حافلة المدرسة في الموعد تماماً عند السابعة والربع.'],
  ],
};

export const FLASHCARDS: readonly Flashcard[] = TOPICS.flatMap((topic) =>
  (RAW_BY_TOPIC[topic.id] ?? []).map(([word, pos, ar, example, exampleAr], idx) => ({
    id: `${topic.id}-${idx + 1}`,
    topicId: topic.id,
    word,
    pos,
    ar,
    example,
    exampleAr,
  })),
);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Formats a Date as local YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Adds whole days to a YYYY-MM-DD string using UTC calendar arithmetic. */
export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** Difference in whole days (target - base). */
export function diffDaysIso(baseIso: string, targetIso: string): number {
  const [y1, m1, d1] = baseIso.split('-').map(Number);
  const [y2, m2, d2] = targetIso.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t2 - t1) / 86_400_000);
}

/** True when a card has never been studied or its due date is today or earlier. */
export function isCardDue(progress: CardProgress | undefined, today: string): boolean {
  if (!progress) return true;
  return progress.dueDate <= today;
}

/** Updates a card's Leitner box and next due date after a review. */
export function reviewCard(
  current: CardProgress | undefined,
  remembered: boolean,
  today: string,
): CardProgress {
  const prevBox: LeitnerBox = current?.box ?? 1;
  const reviews = (current?.reviews ?? 0) + 1;
  const correct = (current?.correct ?? 0) + (remembered ? 1 : 0);

  if (remembered) {
    const nextBox = Math.min(5, prevBox + 1) as LeitnerBox;
    const dueDate = addDaysIso(today, LEITNER_INTERVALS[nextBox]);
    return { box: nextBox, dueDate, reviews, correct };
  }

  return {
    box: 1,
    dueDate: today,
    reviews,
    correct,
  };
}

/** Validates arbitrary parsed JSON into a clean LeitnerState map. */
export function parseLeitnerState(raw: unknown): LeitnerState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const validIds = new Set(FLASHCARDS.map((c) => c.id));
  const out: LeitnerState = {};

  for (const [id, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!validIds.has(id) || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const rec = entry as Record<string, unknown>;
    const box = rec.box;
    const dueDate = rec.dueDate;
    const reviews = rec.reviews;
    const correct = rec.correct;

    if (
      typeof box === 'number' &&
      Number.isInteger(box) &&
      box >= 1 &&
      box <= 5 &&
      typeof dueDate === 'string' &&
      ISO_DATE_RE.test(dueDate) &&
      typeof reviews === 'number' &&
      Number.isFinite(reviews) &&
      reviews >= 0 &&
      typeof correct === 'number' &&
      Number.isFinite(correct) &&
      correct >= 0
    ) {
      out[id] = {
        box: box as LeitnerBox,
        dueDate,
        reviews: Math.floor(reviews),
        correct: Math.min(Math.floor(correct), Math.floor(reviews)),
      };
    }
  }
  return out;
}

export function loadLeitnerState(): LeitnerState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(FLASHCARDS_STORAGE_KEY);
    if (!raw) return {};
    return parseLeitnerState(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function saveLeitnerState(state: LeitnerState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FLASHCARDS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota exceeded or unavailable; ignore gracefully.
  }
}

export function getCardsForTopic(topicId: string): Flashcard[] {
  if (topicId === 'all') return [...FLASHCARDS];
  return FLASHCARDS.filter((c) => c.topicId === topicId);
}

export function getDueCards(
  cards: readonly Flashcard[],
  state: LeitnerState,
  today: string,
): Flashcard[] {
  return cards
    .filter((c) => isCardDue(state[c.id], today))
    .sort((a, b) => (state[a.id]?.box ?? 1) - (state[b.id]?.box ?? 1));
}

export function getBoxCounts(
  cards: readonly Flashcard[],
  state: LeitnerState,
): Record<LeitnerBox, number> {
  const counts: Record<LeitnerBox, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const card of cards) {
    const box = state[card.id]?.box ?? 1;
    counts[box] += 1;
  }
  return counts;
}

export function formatDueArabic(progress: CardProgress | undefined, today: string): string {
  if (!progress) return 'جديدة';
  const diff = diffDaysIso(today, progress.dueDate);
  if (diff <= 0) return 'مستحقة اليوم';
  if (diff === 1) return 'غداً';
  if (diff === 2) return 'بعد يومين';
  if (diff <= 10) return `بعد ${diff} أيام`;
  return `بعد ${diff} يوماً`;
}

export function shuffleCards<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
