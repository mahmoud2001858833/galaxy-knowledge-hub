// «دليل الحكاية» — the heritage sites the guide may use. The site (hikayat-watan/guide/sites.js) has the
// same list; keep the two in step. Facts here are checked by hand: the AI orders and narrates, it never
// adds a site, a price or an opening time.
export type Site = {
  id: string; n: string; en: string; lat: number; lon: number; gov: string;
  tags: string[]; min: number; u?: boolean; season?: string; x: string;
};

export const SITES: Site[] = [
  { id: "petra", n: "البترا", en: "Petra", lat: 30.3229, lon: 35.469, gov: "maan", tags: ["history", "adventure"], min: 420, u: true, x: "عاصمة الأنباط المنحوتة في الصخر الوردي، فيها السيق والخزنة والدير. تراث عالمي منذ 1985." },
  { id: "littlepetra", n: "البترا الصغيرة (سيق البارد)", en: "Little Petra", lat: 30.374, lon: 35.455, gov: "maan", tags: ["history", "family"], min: 60, x: "محطة قوافل نبطية قرب البترا، فيها مبانٍ منحوتة وسقف عليه رسوم نادرة." },
  { id: "rum", n: "وادي رم", en: "Wadi Rum", lat: 29.64, lon: 35.434, gov: "aqaba", tags: ["nature", "adventure"], min: 300, u: true, x: "صحراء الجبال الرملية الحمراء والنقوش الثمودية والنبطية. تراث عالمي مختلط منذ 2011، والمبيت فيه بالمخيمات." },
  { id: "aqaba", n: "العقبة وقلعتها", en: "Aqaba", lat: 29.52, lon: 35.004, gov: "aqaba", tags: ["sea", "history", "family"], min: 240, x: "منفذ الأردن الوحيد على البحر، فيها قلعة مملوكية من القرن السادس عشر وشعاب مرجانية في البحر الأحمر." },
  { id: "jerash", n: "جرش", en: "Jerash", lat: 32.2762, lon: 35.8909, gov: "jerash", tags: ["history", "family"], min: 180, x: "من أكمل المدن الرومانية الباقية: قوس هادريان والساحة البيضاوية وشارع الأعمدة والمسرحان." },
  { id: "ajloun", n: "قلعة عجلون", en: "Ajloun Castle", lat: 32.3256, lon: 35.7272, gov: "ajloun", tags: ["history", "nature", "family"], min: 90, x: "بناها عز الدين أسامة أحد قادة صلاح الدين عام 1184 على جبل عوف، وتحيط بها غابات عجلون." },
  { id: "qais", n: "أم قيس (جدارا)", en: "Umm Qais", lat: 32.6557, lon: 35.6859, gov: "irbid", tags: ["history", "nature"], min: 120, x: "مدينة من الديكابولس، مسرحها من البازلت الأسود، وتطل على بحيرة طبريا والجولان." },
  { id: "pella", n: "طبقة فحل (بيلا)", en: "Pella", lat: 32.45, lon: 35.617, gov: "irbid", tags: ["history"], min: 75, x: "مدينة من الديكابولس سكنها الناس آلاف السنين، وقربها كانت معركة فحل سنة 635م." },
  { id: "citadel", n: "جبل القلعة", en: "Amman Citadel", lat: 31.954, lon: 35.934, gov: "amman", tags: ["history", "family"], min: 90, x: "أقدم أحياء عمّان: معبد هرقل الروماني والقصر الأموي، ومنه إطلالة على وسط البلد." },
  { id: "theatre", n: "المدرج الروماني", en: "Roman Theatre", lat: 31.9517, lon: 35.9396, gov: "amman", tags: ["history", "family"], min: 45, x: "مدرج من القرن الثاني الميلادي في وسط البلد يتسع لنحو ستة آلاف متفرج." },
  { id: "museum", n: "متحف الأردن", en: "The Jordan Museum", lat: 31.9455, lon: 35.9285, gov: "amman", tags: ["history", "family"], min: 120, x: "أكبر متاحف الأردن، فيه تماثيل عين غزال وقطع من مخطوطات البحر الميت." },
  { id: "salt", n: "السلط القديمة", en: "As-Salt", lat: 32.039, lon: 35.727, gov: "balqa", tags: ["history", "family"], min: 120, u: true, x: "مدينة البيوت الصفراء والأدراج، «مكان التسامح والضيافة الحضرية». تراث عالمي منذ 2021." },
  { id: "iraqamir", n: "عراق الأمير وقصر العبد", en: "Iraq al-Amir", lat: 31.913, lon: 35.751, gov: "amman", tags: ["history", "nature"], min: 75, x: "قصر هلنستي من القرن الثاني قبل الميلاد في وادٍ أخضر غرب عمّان، وقربه كهوف قديمة." },
  { id: "madaba", n: "مادبا وخريطة الفسيفساء", en: "Madaba", lat: 31.7184, lon: 35.794, gov: "madaba", tags: ["history", "religious", "family"], min: 90, x: "مدينة الفسيفساء، وفي كنيسة القديس جاورجيوس خريطة من القرن السادس تضم نحو 150 موقعاً." },
  { id: "nebo", n: "جبل نيبو", en: "Mount Nebo", lat: 31.768, lon: 35.7258, gov: "madaba", tags: ["religious", "history", "nature"], min: 60, x: "جبل يرتبط بالنبي موسى عليه السلام، فيه فسيفساء قديمة وإطلالة على البحر الميت ووادي الأردن." },
  { id: "maghtas", n: "المغطس", en: "Baptism Site", lat: 31.8369, lon: 35.5507, gov: "balqa", tags: ["religious", "history"], min: 90, u: true, x: "موقع «بيت عنيا عبر الأردن» على الضفة الشرقية لنهر الأردن. تراث عالمي منذ 2015." },
  { id: "deadsea", n: "البحر الميت", en: "Dead Sea", lat: 31.76, lon: 35.595, gov: "balqa", tags: ["nature", "family"], min: 180, x: "أخفض نقطة على اليابسة، نحو 430 متراً تحت سطح البحر، وماؤه شديد الملوحة فيطفو فيه الجسم." },
  { id: "mujib", n: "محمية الموجب", en: "Wadi Mujib", lat: 31.466, lon: 35.572, gov: "karak", tags: ["nature", "adventure"], min: 180, season: "مسار السيق المائي يفتح عادة من نيسان إلى تشرين الأول فقط", x: "أخفض محمية طبيعية في العالم، ومسارها المائي بين جدران الصخر من أشهر مغامرات الأردن." },
  { id: "main", n: "حمامات ماعين", en: "Ma'in Hot Springs", lat: 31.608, lon: 35.601, gov: "madaba", tags: ["nature", "family"], min: 120, x: "شلالات مياه حارة طبيعية تنحدر في وادٍ بين مادبا والبحر الميت." },
  { id: "mukawir", n: "مكاور", en: "Mukawir", lat: 31.569, lon: 35.625, gov: "madaba", tags: ["history", "religious"], min: 75, x: "قلعة هيرودس على تلة تطل على البحر الميت، ويرتبط المكان بقصة النبي يحيى عليه السلام." },
  { id: "rasas", n: "أم الرصاص", en: "Umm ar-Rasas", lat: 31.501, lon: 35.92, gov: "amman", tags: ["history", "religious"], min: 75, u: true, x: "فيها كنيسة القديس اسطفان بفسيفسائها الشهيرة، وبرج قديم وحيد. تراث عالمي منذ 2004." },
  { id: "karak", n: "قلعة الكرك", en: "Karak Castle", lat: 31.1807, lon: 35.7015, gov: "karak", tags: ["history", "family"], min: 120, x: "من أكبر القلاع في المنطقة، بُنيت نحو 1142، وحاصرها صلاح الدين ثم أعاد الأيوبيون والمماليك تحصينها." },
  { id: "mazar", n: "المزار الجنوبي (مقامات مؤتة)", en: "Al-Mazar", lat: 31.067, lon: 35.7, gov: "karak", tags: ["religious", "history"], min: 60, x: "مقامات الصحابة جعفر بن أبي طالب وزيد بن حارثة وعبدالله بن رواحة، شهداء معركة مؤتة سنة 8هـ." },
  { id: "shobak", n: "قلعة الشوبك", en: "Shobak Castle", lat: 30.531, lon: 35.56, gov: "maan", tags: ["history"], min: 75, x: "قلعة «مونتريال» التي بناها بلدوين الأول عام 1115 على تلة مستديرة، ثم صارت قلعة أيوبية." },
  { id: "dana", n: "محمية ضانا", en: "Dana Reserve", lat: 30.6748, lon: 35.612, gov: "tafilah", tags: ["nature", "adventure"], min: 180, x: "أكبر محمية طبيعية في الأردن، تنحدر من الجبال إلى وادي عربة، وفيها قرية ضانا الحجرية." },
  { id: "feynan", n: "وادي فينان", en: "Feynan", lat: 30.628, lon: 35.491, gov: "tafilah", tags: ["nature", "history", "adventure"], min: 180, x: "من أقدم مواقع تعدين النحاس في العالم، في الطرف الغربي لمحمية ضانا." },
  { id: "amra", n: "قصير عمرة", en: "Qusayr Amra", lat: 31.8019, lon: 36.585, gov: "zarqa", tags: ["history"], min: 45, u: true, x: "مبنى أموي صغير في البادية، تغطي جدرانه رسوم نادرة من الفن الإسلامي المبكر. تراث عالمي منذ 1985." },
  { id: "kharanah", n: "قصر الحرانة", en: "Qasr Kharana", lat: 31.729, lon: 36.463, gov: "amman", tags: ["history"], min: 45, x: "من القصور الأموية في البادية الشرقية، يبدو كحصن مربع وفي داخله نقش من سنة 710م." },
  { id: "azraq", n: "قلعة الأزرق", en: "Azraq Castle", lat: 31.881, lon: 36.827, gov: "zarqa", tags: ["history"], min: 45, x: "قلعة من حجر البازلت الأسود، أقام فيها لورنس وقادة الثورة العربية شتاء 1917–1918." },
  { id: "azraqwet", n: "محمية الأزرق المائية", en: "Azraq Wetland", lat: 31.834, lon: 36.815, gov: "zarqa", tags: ["nature", "family"], min: 75, x: "واحة في قلب الصحراء، ومحطة للطيور المهاجرة بين أفريقيا وأوروبا." },
  { id: "jimal", n: "أم الجمال", en: "Umm al-Jimal", lat: 32.328, lon: 36.368, gov: "mafraq", tags: ["history"], min: 75, u: true, x: "«الواحة السوداء»: بلدة من حجر البازلت سكنها الناس من العهد النبطي إلى الأموي. تراث عالمي منذ 2024." },
];

export const SITE_BY_ID = new Map(SITES.map((s) => [s.id, s]));

/** Road distance is about 1.3× the straight line in Jordan; average ~65 km/h outside cities. */
export function driveMinutes(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(h)) * 1.3;
  return { km: Math.round(km), min: Math.round((km / 65) * 60) };
}
