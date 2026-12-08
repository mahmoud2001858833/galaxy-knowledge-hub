import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Play, RotateCcw, Dna, FlaskConical, Sparkles, Sun, Moon, Shuffle, Zap, Eye, Award } from 'lucide-react';
import QuizSection from '@/components/simulations/QuizSection';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useNavigate } from 'react-router-dom';
import { useGeneticsSimulation, TRAITS, DNA_BASES, MUTATION_TYPES, PunnettGridCell, Trait } from '@/hooks/useGeneticsSimulation';

const GENETICS_QUIZ_QUESTIONS = [
  {
    id: 'gen-1',
    question: 'ما الفرق العلمي الدقيق بين «الجين» و«الأليل»؟',
    options: [
      'الجين هو قطعة من DNA تحدد صفة وراثية معينة، بينما الأليل هو إحدى الصور أو النسخ البديلة لذلك الجين',
      'الأليل هو كروموسوم كامل، بينما الجين هو خلية تناسلية واحدة',
      'الجين يظهر في النباتات فقط، بينما الأليل يظهر في الإنسان فقط',
      'لا يوجد فرق بينهما؛ فكلاهما يصف البروتين الناتج عن الترجمة',
    ],
    correctIndex: 0,
    explanation:
      'الجين موقع وراثي على الكروموسوم يشفّر لصفة محددة (مثل لون العيون)، أما الأليلات فهي الأشكال المختلفة للجين نفسه (مثل أليل العيون البنية B وأليل العيون الزرقاء b).',
  },
  {
    id: 'gen-2',
    question: 'متى تظهر الصفة الوراثية المتنحية في الطراز المظهري للكائن الحي في الوراثة المندلية البسيطة؟',
    options: [
      'عند وجود أليل سائد واحد على الأقل (AA أو Aa)',
      'فقط عند وجود أليلين متنحيين متماثلين معاً (aa)',
      'عند وجود أليل سائد وأليل متنحي معاً (Aa) فقط',
      'لا يمكن للصفة المتنحية أن تظهر أبداً في الأجيال التالية',
    ],
    correctIndex: 1,
    explanation:
      'الأليل السائد يحجب أثر الأليل المتنحي في الحالة الهجينة (Aa)، لذا لا تظهر الصفة المتنحية مظهرياً إلا في الحالة المتماثلة المتنحية (aa).',
  },
  {
    id: 'gen-3',
    question: 'ما الفرق بين الطراز الجيني (Genotype) والطراز المظهري (Phenotype)؟',
    options: [
      'الطراز الجيني هو المظهر الخارجي المرئي، والطراز المظهري هو الرموز الوراثية',
      'الطراز الجيني هو التركيب الأليلي للكائن (مثل Bb)، بينما الطراز المظهري هو الصفة الظاهرة الناتجة عنه (مثل عيون بنية)',
      'الطراز الجيني يتأثر بالبيئة فقط ولا يُورَّث، بينما الطراز المظهري ثابت دائماً',
      'كلاهما متطابقان دائماً ولا يمكن لطرازين جينيين مختلفين إعطاء نفس الطراز المظهري',
    ],
    correctIndex: 1,
    explanation:
      'الطراز الجيني يعبّر عن الأليلات التي يحملها الكائن (BB أو Bb أو bb)، بينما الطراز المظهري هو التعبير الفعلي للصفة؛ ويمكن لـ BB وBb أن يعطيا نفس الطراز المظهري السائد.',
  },
  {
    id: 'gen-4',
    question: 'عند تهجين فردين هجينين لصفة مندلية واحدة (Aa × Aa) باستخدام مربع بانيت، ما النسبة الجينية والنسبة المظهرية المتوقعة في الجيل الناتج؟',
    options: [
      'النسبة الجينية 1:1، والنسبة المظهرية 1:1',
      'النسبة الجينية 1:2:1 (AA : Aa : aa)، والنسبة المظهرية 3:1 (سائد : متنحي)',
      'النسبة الجينية 3:1، والنسبة المظهرية 1:2:1',
      'جميع الأفراد الناتجين يحملون الطراز الجيني Aa بنسبة 100%',
    ],
    correctIndex: 1,
    explanation:
      'في التهجين Aa × Aa ينتج مربع بانيت 4 احتمالات: 1 AA و2 Aa و1 aa، أي نسبة جينية 1:2:1، وبما أن AA وAa يظهران الصفة السائدة فتكون النسبة المظهرية 3 سائد : 1 متنحي.',
  },
  {
    id: 'gen-5',
    question: 'إذا تم تهجين أب هجين (Bb) مع أم متماثلة متنحية (bb)، فما احتمال أن يرث الابن الصفة المتنحية (bb)؟',
    options: ['0%', '25%', '50%', '75%'],
    correctIndex: 2,
    explanation:
      'أمشاج الأب هي (B وb) وأمشاج الأم هي (b وb)، فينتج مربع بانيت: Bb، Bb، bb، bb؛ أي أن احتمال ظهور الطراز المتنحي bb هو 2/4 = 50%.',
  },
  {
    id: 'gen-6',
    question: 'كيف ترتبط القواعد النيتروجينية المتقابلة في جزيء الحمض النووي DNA؟',
    options: [
      'A يرتبط مع G، وC يرتبط مع T',
      'A يرتبط مع T برابطتين هيدروجينيتين، وG يرتبط مع C بثلاث روابط هيدروجينية',
      'A يرتبط مع C بثلاث روابط، وG يرتبط مع T برابطتين',
      'جميع القواعد ترتبط ببعضها عشوائياً دون قاعدة محددة',
    ],
    correctIndex: 1,
    explanation:
      'وفق قاعدة الازدواج القاعدي التكميلي لشارغاف وواتسون وكريك، يرتبط الأدينين (A) بالثايمين (T) برابطتين هيدروجينيتين، والغوانين (G) بالسيتوسين (C) بثلاث روابط هيدروجينية.',
  },
  {
    id: 'gen-7',
    question: 'إذا كان تسلسل إحدى سلسلتي جزيء DNA هو 5\'-ATGCCA-3\'، فما التسلسل المكمّل لها على السلسلة المقابلة؟',
    options: ['3\'-TACGGT-5\'', '3\'-ATGCCA-5\'', '3\'-UACGGU-5\'', '3\'-CGTATC-5\''],
    correctIndex: 0,
    explanation:
      'بتطبيق الازدواج التكميلي (A↔T وG↔C) لكل قاعدة بالترتيب: A→T، T→A، G→C، C→G، C→G، A→T، فتكون السلسلة المكمّلة 3\'-TACGGT-5\'.',
  },
  {
    id: 'gen-8',
    question: 'لماذا يُوصَف تضاعف الحمض النووي DNA بأنه «تضاعف شبه محافظ» (Semi-conservative)؟',
    options: [
      'لأن نصف القواعد النيتروجينية يُفقد أثناء التضاعف',
      'لأن كل جزيء DNA ناتج يتكوّن من سلسلة أصلية قديمة وسلسلة جديدة مكمّلة لها',
      'لأن التضاعف يحدث في نصف خلايا الجسم فقط',
      'لأن أحد الجزيئين الناتجين يكون قديماً بالكامل والآخر جديداً بالكامل',
    ],
    correctIndex: 1,
    explanation:
      'أثناء التضاعف تنفصل السلسلتان الأصليتان وتعمل كل منهما قالباً لبناء سلسلة جديدة مكمّلة، فيحتوي كل جزيء DNA جديد على سلسلة قديمة وأخرى جديدة.',
  },
  {
    id: 'gen-9',
    question: 'ما الدور الأساسي لإنزيم بلمرة الـ DNA (DNA Polymerase) أثناء عملية التضاعف؟',
    options: [
      'كسر الروابط الهيدروجينية وفك التواء اللولب المزدوج',
      'إضافة النيوكليوتيدات المكمّلة وبناء السلسلة الجديدة في الاتجاه 5\' → 3\' مع تدقيق الأخطاء',
      'تحويل جزيء DNA إلى بروتين مباشرة داخل النواة',
      'تدمير السلسلة الأصلية بعد انتهاء التضاعف',
    ],
    correctIndex: 1,
    explanation:
      'يقوم إنزيم الهيليكيز بفك اللولب المزدوج، بينما يضيف DNA Polymerase النيوكليوتيدات المكمّلة في الاتجاه 5\' → 3\' ويمتلك قدرة تدقيق لإصلاح أخطاء الازدواج.',
  },
  {
    id: 'gen-10',
    question: 'ما الفرق بين السلسلة القائدة (Leading Strand) والسلسلة المتأخرة (Lagging Strand) أثناء تضاعف DNA؟',
    options: [
      'السلسلة القائدة تُبنى بشكل مستمر نحو شوكة التضاعف، بينما المتأخرة تُبنى بشكل متقطع على هيئة قطع أوكازاكي يربطها إنزيم اللايغيز',
      'السلسلة القائدة تحتوي على RNA فقط، بينما المتأخرة تحتوي على DNA فقط',
      'السلسلة المتأخرة تُبنى في الاتجاه 3\' → 5\' دون الحاجة لأي إنزيمات',
      'السلسلة القائدة لا تحتاج إلى إنزيم DNA Polymerase',
    ],
    correctIndex: 0,
    explanation:
      'لأن DNA Polymerase لا يبني إلا في الاتجاه 5\' → 3\'، تُصنَّع السلسلة القائدة بصورة مستمرة، أما السلسلة المتأخرة فتُصنَّع على هيئة قطع قصيرة (أوكازاكي) ثم يربطها إنزيم DNA Ligase.',
  },
  {
    id: 'gen-11',
    question: 'ما المقصود بالطفرة الجينية (Genetic Mutation)؟',
    options: [
      'انقسام الخلية الطبيعي لإنتاج خليتين متطابقتين تماماً',
      'تغيّر دائم في تسلسل القواعد النيتروجينية في جزيء DNA',
      'تغيّر مؤقت في لون الجلد بسبب التعرض للشمس دون تغير في DNA',
      'عملية ارتباط القواعد A مع T وG مع C بشكل صحيح',
    ],
    correctIndex: 1,
    explanation:
      'الطفرة الجينية هي أي تغير دائم في تسلسل النيوكليوتيدات في DNA، سواء كان استبدالاً أو حذفاً أو إضافة، وقد تحدث تلقائياً أثناء التضاعف أو بفعل عوامل مطفّرة.',
  },
  {
    id: 'gen-12',
    question: 'في طفرة الاستبدال (Substitution)، متى تُسمى الطفرة «طفرة صامتة» (Silent Mutation)؟',
    options: [
      'عندما يؤدي استبدال القاعدة إلى توقف بناء البروتين مبكراً',
      'عندما ينتج عن الكودون الجديد الحمض الأميني نفسه فلا يتغير البروتين الناتج',
      'عندما تُحذف ثلاث قواعد متتالية من منتصف الجين',
      'عندما يتغير ترتيب جميع الأحماض الأمينية حتى نهاية السلسلة',
    ],
    correctIndex: 1,
    explanation:
      'بسبب تعدد الشيفرة الوراثية (أكثر من كودون يشفر للحمض الأميني نفسه)، قد يغير الاستبدال قاعدة واحدة دون تغيير الحمض الأميني الناتج، فتُسمى طفرة صامتة.',
  },
  {
    id: 'gen-13',
    question: 'لماذا تُعدّ طفرات الحذف (Deletion) أو الإضافة (Insertion) لقاعدة نيتروجينية واحدة أخطر عادةً من طفرة الاستبدال؟',
    options: [
      'لأنها تسبب إزاحة في إطار القراءة (Frameshift) فتغيّر جميع الكودونات والأحماض الأمينية التي تلي موقع الطفرة',
      'لأنها تمنع جزيء DNA من التضاعف مرة أخرى في الخلية',
      'لأنها تؤثر في الكروموسومات الجنسية فقط',
      'لأنها لا يمكن أن تحدث إلا في الفيروسات',
    ],
    correctIndex: 0,
    explanation:
      'بما أن الشيفرة الوراثية تُقرأ في ثلاثيات (كودونات)، فإن حذف أو إضافة قاعدة واحدة يزيح إطار القراءة بالكامل لما بعدها، ما ينتج عنه غالباً بروتين مختلف أو غير وظيفي.',
  },
  {
    id: 'gen-14',
    question: 'أي نوع من الطفرات يمكن أن ينتقل وراثياً من الآباء إلى الأبناء؟',
    options: [
      'الطفرات الجسمية (Somatic Mutations) في خلايا الجلد أو الكبد',
      'الطفرات الجنسية/المشيجية (Germline Mutations) التي تحدث في الخلايا التناسلية (الأمشاج)',
      'جميع الطفرات الجسمية الناتجة عن الأشعة فوق البنفسجية على الجلد',
      'لا توجد أي طفرات يمكن أن تنتقل للأبناء',
    ],
    correctIndex: 1,
    explanation:
      'الطفرات التي تحدث في الخلايا التناسلية (الحيوانات المنوية أو البويضات) تُورَّث للأجيال القادمة، أما الطفرات الجسمية فتقتصر على الفرد الذي حدثت فيه.',
  },
  {
    id: 'gen-15',
    question: 'ما الوصف العلمي الأدق لتأثير الطفرات الجينية على الكائنات الحية؟',
    options: [
      'جميع الطفرات ضارة وقاتلة دائماً دون استثناء',
      'جميع الطفرات مفيدة وتمنح الكائن الحي صفات خارقة فوراً',
      'معظم الطفرات محايدة أو ضارة، لكن نسبة قليلة منها قد تكون مفيدة وتُسهم في التنوع الوراثي والتكيّف',
      'الطفرات لا تؤثر إطلاقاً في بناء البروتينات أو الصفات الوراثية',
    ],
    correctIndex: 2,
    explanation:
      'تتباين آثار الطفرات بين محايدة (لا تغير الوظيفة) وضارة (قد تسبب أمراضاً وراثية) ومفيدة أحياناً، وهي المصدر الأساسي للتنوع الوراثي.',
  },
];

// DNA Helix 3D Animation Component - Enhanced
const DNAHelix = ({ sequence, isReplicating, replicationProgress }: { 
  sequence: string[]; 
  isReplicating: boolean;
  replicationProgress: number;
}) => {
  const baseColors: Record<string, string> = {
    'A': '#FF6B6B', 'T': '#4ECDC4', 'G': '#45B7D1', 'C': '#96CEB4'
  };
  const complementary: Record<string, string> = { 'A': 'T', 'T': 'A', 'G': 'C', 'C': 'G' };

  const replicatedIndex = Math.floor((replicationProgress / 100) * sequence.length);

  return (
    <div className="relative h-[450px] overflow-hidden bg-gradient-to-b from-gray-900 via-purple-900/30 to-gray-900 rounded-xl border border-purple-500/30">
      {/* Background glow effect */}
      <div className="absolute inset-0 bg-gradient-radial from-purple-600/10 via-transparent to-transparent" />
      
      {/* Progress bar at top */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-gray-800">
        <motion.div
          className="h-full bg-gradient-to-r from-cyan-400 via-green-400 to-cyan-400"
          style={{ width: `${replicationProgress}%` }}
          transition={{ duration: 0.1 }}
        />
      </div>
      
      {/* Replication status */}
      {isReplicating && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-yellow-500 to-orange-500 text-black px-4 py-2 rounded-full text-sm font-bold z-20 shadow-lg"
        >
          🧬 جاري التضاعف... {Math.round(replicationProgress)}%
        </motion.div>
      )}

      {replicationProgress >= 100 && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full text-sm font-bold z-20 shadow-lg"
        >
          ✅ اكتمل التضاعف!
        </motion.div>
      )}
      
      <div className="flex justify-center items-start h-full pt-16 pb-8 overflow-y-auto">
        <div className="relative flex flex-col gap-1">
          {sequence.map((base, i) => {
            const isReplicated = i < replicatedIndex;
            const isCurrentlyReplicating = i === replicatedIndex && isReplicating;
            const angle = i * 20;
            const xOffset = Math.sin(angle * Math.PI / 180) * 25;
            
            return (
              <motion.div
                key={i}
                className="flex items-center justify-center relative"
                initial={{ opacity: 0, x: -30 }}
                animate={{ 
                  opacity: 1, 
                  x: 0
                }}
                transition={{ delay: i * 0.03, duration: 0.3 }}
              >
                {/* New complementary strand (left) - appears during replication */}
                <AnimatePresence>
                  {isReplicated && (
                    <motion.div
                      initial={{ opacity: 0, x: 30, scale: 0 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg mr-1"
                      style={{ 
                        backgroundColor: baseColors[complementary[base]],
                        boxShadow: `0 0 12px ${baseColors[complementary[base]]}80`
                      }}
                    >
                      {complementary[base]}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Original strand - left base */}
                <motion.div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-lg relative"
                  style={{ 
                    backgroundColor: baseColors[base],
                    boxShadow: isCurrentlyReplicating ? `0 0 25px ${baseColors[base]}` : `0 0 12px ${baseColors[base]}60`,
                    marginLeft: isReplicated ? xOffset - 20 : xOffset
                  }}
                  animate={{ 
                    scale: isCurrentlyReplicating ? [1, 1.15, 1] : 1,
                  }}
                  transition={{ duration: 0.3, repeat: isCurrentlyReplicating ? Infinity : 0 }}
                >
                  {base}
                  {isCurrentlyReplicating && (
                    <motion.div 
                      className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full"
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ duration: 0.4, repeat: Infinity }}
                    />
                  )}
                </motion.div>

                {/* Hydrogen bonds */}
                <motion.div 
                  className="w-14 h-1 mx-1 flex items-center justify-center gap-0.5"
                  animate={{ 
                    opacity: isReplicated ? 0.2 : 1,
                    scaleX: isReplicated ? 0.5 : 1
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-white/70" />
                  <div className={`flex-1 h-0.5 ${base === 'A' || base === 'T' ? 'bg-white/50' : 'bg-white/70'}`} />
                  {(base === 'G' || base === 'C') && <div className="flex-1 h-0.5 bg-white/70" />}
                  <div className="w-1.5 h-1.5 rounded-full bg-white/70" />
                </motion.div>

                {/* Complementary strand - right base */}
                <motion.div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-lg"
                  style={{ 
                    backgroundColor: baseColors[complementary[base]],
                    boxShadow: isCurrentlyReplicating ? `0 0 25px ${baseColors[complementary[base]]}` : `0 0 12px ${baseColors[complementary[base]]}60`,
                    marginRight: isReplicated ? -xOffset - 20 : -xOffset
                  }}
                  animate={{ 
                    scale: isCurrentlyReplicating ? [1, 1.15, 1] : 1,
                  }}
                  transition={{ duration: 0.3, repeat: isCurrentlyReplicating ? Infinity : 0 }}
                >
                  {complementary[base]}
                </motion.div>

                {/* New original strand (right) - appears during replication */}
                <AnimatePresence>
                  {isReplicated && (
                    <motion.div
                      initial={{ opacity: 0, x: -30, scale: 0 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg ml-1"
                      style={{ 
                        backgroundColor: baseColors[base],
                        boxShadow: `0 0 12px ${baseColors[base]}80`
                      }}
                    >
                      {base}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Labels */}
      <div className="absolute bottom-4 left-4 right-4 flex justify-between text-xs text-gray-400">
        <span>5' → 3' (سلسلة قائدة)</span>
        <span>3' ← 5' (سلسلة متأخرة)</span>
      </div>

      {/* DNA Polymerase indicator */}
      {isReplicating && replicationProgress < 100 && (
        <motion.div
          className="absolute right-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-black px-3 py-1 rounded-full text-xs font-bold shadow-lg"
          style={{ top: `${80 + (replicationProgress / 100) * 300}px` }}
          animate={{ x: [0, 5, 0] }}
          transition={{ repeat: Infinity, duration: 0.5 }}
        >
          ⚡ DNA Polymerase
        </motion.div>
      )}
    </div>
  );
};

// Enhanced Punnett Square Component
const PunnettSquareVisual = ({ 
  parent1Gametes, 
  parent2Gametes, 
  grid, 
  isDarkMode,
  currentTrait,
  crossCount
}: {
  parent1Gametes: string[];
  parent2Gametes: string[];
  grid: PunnettGridCell[][];
  isDarkMode: boolean;
  currentTrait: Trait | undefined;
  crossCount: number;
}) => {
  return (
    <motion.div
      key={`punnett-visual-${crossCount}`}
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="relative"
    >
      {/* Decorative elements */}
      <div className="absolute -inset-2 bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-blue-500/20 blur-xl rounded-3xl pointer-events-none" />
      
      <div className="relative bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl p-5 border border-purple-500/30 shadow-2xl">
        {/* Top Header: Mother's Gametes */}
        <div className="text-center mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-pink-500/20 text-pink-300 border border-pink-500/30">
            👩 أمشاج الأم (♀)
          </span>
        </div>

        {/* 3x3 Aligned Grid */}
        <div className="grid grid-cols-[64px_1fr_1fr] gap-2.5 items-center">
          {/* Top-corner spacer */}
          <div className="h-14 rounded-xl border border-dashed border-gray-600/60 bg-gray-800/40 flex flex-col items-center justify-center text-[10px] text-gray-400 font-semibold p-1 text-center">
            <span className="text-pink-400">♀ الأم</span>
            <span className="text-gray-500 text-[8px]">×</span>
            <span className="text-blue-400">♂ الأب</span>
          </div>

          {/* Mother Gamete 1 */}
          <motion.div
            initial={{ y: -15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="h-14 bg-gradient-to-br from-pink-600 to-rose-600 rounded-xl flex flex-col items-center justify-center text-white font-extrabold shadow-lg border border-pink-400/30"
          >
            <span className="text-xl leading-none">{parent2Gametes[0]}</span>
            <span className="text-[10px] text-pink-200 opacity-90 mt-0.5">مشيج 1</span>
          </motion.div>

          {/* Mother Gamete 2 */}
          <motion.div
            initial={{ y: -15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.3 }}
            className="h-14 bg-gradient-to-br from-pink-600 to-rose-600 rounded-xl flex flex-col items-center justify-center text-white font-extrabold shadow-lg border border-pink-400/30"
          >
            <span className="text-xl leading-none">{parent2Gametes[1]}</span>
            <span className="text-[10px] text-pink-200 opacity-90 mt-0.5">مشيج 2</span>
          </motion.div>

          {/* Row 1: Father Gamete 1 */}
          <motion.div
            initial={{ x: 15, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.3 }}
            className="h-24 bg-gradient-to-b from-blue-600 to-indigo-700 rounded-xl flex flex-col items-center justify-center text-white font-extrabold shadow-lg border border-blue-400/30 p-1"
          >
            <span className="text-xs text-blue-200 opacity-90">الأب ♂</span>
            <span className="text-2xl font-black my-0.5">{parent1Gametes[0]}</span>
            <span className="text-[9px] text-blue-200/80">مشيج 1</span>
          </motion.div>

          {/* Cell (0, 0) */}
          {grid[0] && grid[0][0] && (
            <motion.div
              key={`cell-0-0-${crossCount}`}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.25, type: 'spring', stiffness: 220 }}
              className={`h-24 rounded-xl flex flex-col items-center justify-center p-2 text-center shadow-lg transition-transform hover:scale-105 border ${
                grid[0][0].isDominant
                  ? 'bg-gradient-to-br from-emerald-600/90 to-teal-700/90 border-emerald-400/40 text-white shadow-emerald-900/30'
                  : 'bg-gradient-to-br from-amber-600/90 to-orange-700/90 border-amber-400/40 text-white shadow-amber-900/30'
              }`}
            >
              <span className="text-2xl font-black tracking-wider drop-shadow">{grid[0][0].genotype}</span>
              <span className="text-xs font-bold mt-1 line-clamp-1">{grid[0][0].phenotype}</span>
              <span className="text-[10px] opacity-90 mt-0.5 px-2 py-0.5 rounded-full bg-black/25">
                {grid[0][0].isDominant ? (grid[0][0].isHeterozygous ? 'سائد هجين' : 'سائد نقي') : 'متنحي نقي'}
              </span>
            </motion.div>
          )}

          {/* Cell (0, 1) */}
          {grid[0] && grid[0][1] && (
            <motion.div
              key={`cell-0-1-${crossCount}`}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.3, type: 'spring', stiffness: 220 }}
              className={`h-24 rounded-xl flex flex-col items-center justify-center p-2 text-center shadow-lg transition-transform hover:scale-105 border ${
                grid[0][1].isDominant
                  ? 'bg-gradient-to-br from-emerald-600/90 to-teal-700/90 border-emerald-400/40 text-white shadow-emerald-900/30'
                  : 'bg-gradient-to-br from-amber-600/90 to-orange-700/90 border-amber-400/40 text-white shadow-amber-900/30'
              }`}
            >
              <span className="text-2xl font-black tracking-wider drop-shadow">{grid[0][1].genotype}</span>
              <span className="text-xs font-bold mt-1 line-clamp-1">{grid[0][1].phenotype}</span>
              <span className="text-[10px] opacity-90 mt-0.5 px-2 py-0.5 rounded-full bg-black/25">
                {grid[0][1].isDominant ? (grid[0][1].isHeterozygous ? 'سائد هجين' : 'سائد نقي') : 'متنحي نقي'}
              </span>
            </motion.div>
          )}

          {/* Row 2: Father Gamete 2 */}
          <motion.div
            initial={{ x: 15, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.35, duration: 0.3 }}
            className="h-24 bg-gradient-to-b from-blue-600 to-indigo-700 rounded-xl flex flex-col items-center justify-center text-white font-extrabold shadow-lg border border-blue-400/30 p-1"
          >
            <span className="text-xs text-blue-200 opacity-90">الأب ♂</span>
            <span className="text-2xl font-black my-0.5">{parent1Gametes[1]}</span>
            <span className="text-[9px] text-blue-200/80">مشيج 2</span>
          </motion.div>

          {/* Cell (1, 0) */}
          {grid[1] && grid[1][0] && (
            <motion.div
              key={`cell-1-0-${crossCount}`}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.4, type: 'spring', stiffness: 220 }}
              className={`h-24 rounded-xl flex flex-col items-center justify-center p-2 text-center shadow-lg transition-transform hover:scale-105 border ${
                grid[1][0].isDominant
                  ? 'bg-gradient-to-br from-emerald-600/90 to-teal-700/90 border-emerald-400/40 text-white shadow-emerald-900/30'
                  : 'bg-gradient-to-br from-amber-600/90 to-orange-700/90 border-amber-400/40 text-white shadow-amber-900/30'
              }`}
            >
              <span className="text-2xl font-black tracking-wider drop-shadow">{grid[1][0].genotype}</span>
              <span className="text-xs font-bold mt-1 line-clamp-1">{grid[1][0].phenotype}</span>
              <span className="text-[10px] opacity-90 mt-0.5 px-2 py-0.5 rounded-full bg-black/25">
                {grid[1][0].isDominant ? (grid[1][0].isHeterozygous ? 'سائد هجين' : 'سائد نقي') : 'متنحي نقي'}
              </span>
            </motion.div>
          )}

          {/* Cell (1, 1) */}
          {grid[1] && grid[1][1] && (
            <motion.div
              key={`cell-1-1-${crossCount}`}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.45, type: 'spring', stiffness: 220 }}
              className={`h-24 rounded-xl flex flex-col items-center justify-center p-2 text-center shadow-lg transition-transform hover:scale-105 border ${
                grid[1][1].isDominant
                  ? 'bg-gradient-to-br from-emerald-600/90 to-teal-700/90 border-emerald-400/40 text-white shadow-emerald-900/30'
                  : 'bg-gradient-to-br from-amber-600/90 to-orange-700/90 border-amber-400/40 text-white shadow-amber-900/30'
              }`}
            >
              <span className="text-2xl font-black tracking-wider drop-shadow">{grid[1][1].genotype}</span>
              <span className="text-xs font-bold mt-1 line-clamp-1">{grid[1][1].phenotype}</span>
              <span className="text-[10px] opacity-90 mt-0.5 px-2 py-0.5 rounded-full bg-black/25">
                {grid[1][1].isDominant ? (grid[1][1].isHeterozygous ? 'سائد هجين' : 'سائد نقي') : 'متنحي نقي'}
              </span>
            </motion.div>
          )}
        </div>

        {/* Legend */}
        <div className="mt-5 pt-3 border-t border-gray-700/60 flex flex-wrap justify-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-gradient-to-r from-emerald-500 to-teal-600" />
            <span className="text-gray-300 font-medium">طراز مظهري سائد</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-gradient-to-r from-amber-500 to-orange-600" />
            <span className="text-gray-300 font-medium">طراز مظهري متنحي</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-gradient-to-r from-blue-600 to-indigo-600" />
            <span className="text-gray-300 font-medium">مشيج الأب ♂</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded bg-gradient-to-r from-pink-600 to-rose-600" />
            <span className="text-gray-300 font-medium">مشيج الأم ♀</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// Mutation Comparison Component
const MutationVisual = ({
  original,
  mutated,
  mutationType,
  isDarkMode
}: {
  original: string[];
  mutated: string[];
  mutationType: string;
  isDarkMode: boolean;
}) => {
  const baseColors: Record<string, string> = {
    'A': '#FF6B6B', 'T': '#4ECDC4', 'G': '#45B7D1', 'C': '#96CEB4'
  };

  const getMutationLabel = () => {
    switch (mutationType) {
      case 'substitution': return '🔄 استبدال';
      case 'deletion': return '❌ حذف';
      case 'insertion': return '➕ إضافة';
      default: return '🧬 طفرة';
    }
  };

  return (
    <div className="space-y-6">
      {/* Original Sequence */}
      <div className="bg-gray-800/50 rounded-xl p-4">
        <h4 className="text-green-400 font-bold mb-3 flex items-center gap-2">
          <span className="text-2xl">✅</span> التسلسل الأصلي
        </h4>
        <div className="flex flex-wrap gap-1">
          {original.slice(0, 15).map((base, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.03 }}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold shadow-lg"
              style={{ 
                backgroundColor: baseColors[base],
                boxShadow: `0 0 10px ${baseColors[base]}40`
              }}
            >
              {base}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Mutation Indicator */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="flex justify-center"
      >
        <div className="bg-gradient-to-r from-red-600 to-orange-600 px-6 py-3 rounded-full text-white font-bold flex items-center gap-2 shadow-xl">
          <Zap className="w-5 h-5 animate-pulse" />
          {getMutationLabel()}
        </div>
      </motion.div>

      {/* Mutated Sequence */}
      <div className="bg-gray-800/50 rounded-xl p-4">
        <h4 className="text-red-400 font-bold mb-3 flex items-center gap-2">
          <span className="text-2xl">⚠️</span> التسلسل بعد الطفرة
        </h4>
        <div className="flex flex-wrap gap-1">
          {mutated.slice(0, 15).map((base, i) => {
            const isDifferent = original[i] !== base;
            return (
              <motion.div
                key={i}
                initial={{ scale: 0, rotate: isDifferent ? 180 : 0 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: i * 0.03 + 0.5 }}
                className={`w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold shadow-lg relative
                  ${isDifferent ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-gray-900' : ''}`}
                style={{ 
                  backgroundColor: baseColors[base],
                  boxShadow: isDifferent ? `0 0 20px #ef444450` : `0 0 10px ${baseColors[base]}40`
                }}
              >
                {base}
                {isDifferent && (
                  <motion.span
                    className="absolute -top-1 -right-1 text-xs"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                  >
                    ⚡
                  </motion.span>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Effect description */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
        className="bg-gradient-to-r from-red-900/30 to-orange-900/30 rounded-xl p-4 border border-red-500/30"
      >
        <h4 className="text-orange-400 font-bold mb-2">💡 تأثير الطفرة:</h4>
        <p className="text-gray-300 text-sm">
          {mutationType === 'substitution' && 'تم استبدال قاعدة نيتروجينية بأخرى، مما قد يؤدي إلى تغيير الحمض الأميني الناتج.'}
          {mutationType === 'deletion' && 'تم حذف قاعدة نيتروجينية، مما يسبب إزاحة إطار القراءة وتغيير جميع الأحماض الأمينية التالية.'}
          {mutationType === 'insertion' && 'تم إضافة قاعدة نيتروجينية جديدة، مما يسبب إزاحة إطار القراءة.'}
          {mutationType === 'silent' && 'طفرة صامتة: تغيّرت القاعدة النيتروجينية دون تغيير الحمض الأميني الناتج بفضل تعدد الشيفرة الوراثية.'}
          {mutationType === 'beneficial' && 'طفرة مفيدة: قد تحسّن من وظيفة البروتين الناتج وتُسهم في التكيّف والتنوع الوراثي.'}
        </p>
      </motion.div>
    </div>
  );
};

const GeneticsLabSimulation = () => {
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState('punnett');
  const [replicationProgress, setReplicationProgress] = useState(0);

  const {
    state,
    currentTrait,
    phenotypeRatios,
    genotypeRatios,
    dnaSequenceString,
    complementaryString,
    mutationComparison,
    setSelectedTrait,
    setParentGenotype,
    calculatePunnettSquare,
    generateNewDNASequence,
    startReplication,
    advanceReplication,
    stopReplication,
    applyMutation,
    resetMutation,
  } = useGeneticsSimulation();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (state.isReplicating) {
      const totalSteps = Math.max(1, state.dnaSequence.length * 2);
      const stepIncrement = 100 / totalSteps;
      interval = setInterval(() => {
        setReplicationProgress(prev => {
          const newProgress = prev + stepIncrement;
          if (newProgress >= 99.9) {
            stopReplication();
            return 100;
          }
          return newProgress;
        });
        advanceReplication();
      }, 80);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [state.isReplicating, state.dnaSequence.length, advanceReplication, stopReplication]);

  // Reset progress when starting a new sequence
  useEffect(() => {
    if (!state.isReplicating && state.replicationStep === 0 && replicationProgress > 0 && replicationProgress < 100) {
      setReplicationProgress(0);
    }
  }, [state.isReplicating, state.replicationStep, replicationProgress]);

  // Auto-reset after completion celebration
  useEffect(() => {
    if (!state.isReplicating && replicationProgress >= 100) {
      const timeout = setTimeout(() => setReplicationProgress(0), 2500);
      return () => clearTimeout(timeout);
    }
  }, [state.isReplicating, replicationProgress]);

  const baseColors: Record<string, string> = {
    'A': '#FF6B6B', 'T': '#4ECDC4', 'G': '#45B7D1', 'C': '#96CEB4'
  };

  const getGenotypeOptions = () => {
    if (!currentTrait) return [];
    const [dominant, recessive] = currentTrait.alleles;
    return [
      { value: `${dominant.symbol}${dominant.symbol}`, label: `${dominant.symbol}${dominant.symbol} (متماثل سائد)`, genotype: [dominant.symbol, dominant.symbol] },
      { value: `${dominant.symbol}${recessive.symbol}`, label: `${dominant.symbol}${recessive.symbol} (هجين)`, genotype: [dominant.symbol, recessive.symbol] },
      { value: `${recessive.symbol}${recessive.symbol}`, label: `${recessive.symbol}${recessive.symbol} (متماثل متنحي)`, genotype: [recessive.symbol, recessive.symbol] }
    ];
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gradient-to-br from-purple-950 via-gray-900 to-green-950' : 'bg-gradient-to-br from-purple-50 via-white to-green-50'} transition-colors duration-500`}>
      {/* Floating DNA decorations */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-6xl opacity-10"
            style={{ left: `${i * 20 + 10}%`, top: `${Math.random() * 80}%` }}
            animate={{ y: [0, -20, 0], rotate: [0, 10, 0] }}
            transition={{ duration: 5 + i, repeat: Infinity, ease: 'easeInOut' }}
          >
            🧬
          </motion.div>
        ))}
      </div>

      {/* Header */}
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="p-4 flex items-center justify-between relative z-10"
      >
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className={isDarkMode ? 'text-white hover:bg-white/10' : 'text-gray-800'}
          >
            <ArrowLeft className="w-5 h-5 ml-2" />
            رجوع
          </Button>
          <h1 className={`text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
            🧬 مختبر الوراثة والجينات
          </h1>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsDarkMode(!isDarkMode)}
          className={isDarkMode ? 'text-white' : 'text-gray-800'}
        >
          {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </Button>
      </motion.div>

      <div className="p-4 relative z-10">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-2 sm:grid-cols-4 mb-4 bg-gray-800/50 p-1 gap-1">
            <TabsTrigger value="punnett" className="gap-2 data-[state=active]:bg-purple-600">
              <FlaskConical className="w-4 h-4" />
              مربع بانيت
            </TabsTrigger>
            <TabsTrigger value="dna" className="gap-2 data-[state=active]:bg-blue-600">
              <Dna className="w-4 h-4" />
              تضاعف DNA
            </TabsTrigger>
            <TabsTrigger value="mutations" className="gap-2 data-[state=active]:bg-red-600">
              <Sparkles className="w-4 h-4" />
              الطفرات
            </TabsTrigger>
            <TabsTrigger value="quiz" className="gap-2 data-[state=active]:bg-emerald-600">
              <Award className="w-4 h-4" />
              اختبار الفهم
            </TabsTrigger>
          </TabsList>

          {/* Punnett Square Tab */}
          <TabsContent value="punnett">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className={`p-6 ${isDarkMode ? 'bg-gray-900/70 border-purple-500/30 backdrop-blur-sm' : 'bg-white'}`}>
                <h3 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : ''}`}>
                  🔬 اختيار الصفة الوراثية
                </h3>

                <Select value={state.selectedTrait} onValueChange={setSelectedTrait}>
                  <SelectTrigger className={isDarkMode ? 'bg-gray-800 border-gray-600 text-white' : ''}>
                    <SelectValue placeholder="اختر صفة" />
                  </SelectTrigger>
                  <SelectContent>
                    {TRAITS.map(trait => (
                      <SelectItem key={trait.id} value={trait.id}>
                        {trait.nameAr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {currentTrait && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 space-y-4"
                  >
                    <div className={`p-4 rounded-xl ${isDarkMode ? 'bg-gradient-to-r from-purple-900/50 to-pink-900/50' : 'bg-gray-100'}`}>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        <strong className="text-green-400">الأليل السائد ({currentTrait.alleles[0].symbol}):</strong> {currentTrait.alleles[0].nameAr}
                      </p>
                      <p className={`text-sm mt-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        <strong className="text-yellow-400">الأليل المتنحي ({currentTrait.alleles[1].symbol}):</strong> {currentTrait.alleles[1].nameAr}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className={`block mb-2 font-bold ${isDarkMode ? 'text-white' : ''}`}>
                          👨 الأب (الطراز الجيني)
                        </label>
                        <div className="flex gap-2 flex-wrap">
                          {getGenotypeOptions().map(opt => (
                            <Button
                              key={opt.value}
                              variant={state.parent1.genotype.join('') === opt.value ? 'default' : 'outline'}
                              onClick={() => setParentGenotype(1, opt.genotype as [string, string])}
                              className={`${state.parent1.genotype.join('') === opt.value ? 'bg-blue-600 hover:bg-blue-700' : ''} ${state.parent1.genotype.join('') !== opt.value && isDarkMode ? 'border-gray-600 text-white' : ''}`}
                            >
                              {opt.label}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className={`block mb-2 font-bold ${isDarkMode ? 'text-white' : ''}`}>
                          👩 الأم (الطراز الجيني)
                        </label>
                        <div className="flex gap-2 flex-wrap">
                          {getGenotypeOptions().map(opt => (
                            <Button
                              key={opt.value}
                              variant={state.parent2.genotype.join('') === opt.value ? 'default' : 'outline'}
                              onClick={() => setParentGenotype(2, opt.genotype as [string, string])}
                              className={`${state.parent2.genotype.join('') === opt.value ? 'bg-pink-600 hover:bg-pink-700' : ''} ${state.parent2.genotype.join('') !== opt.value && isDarkMode ? 'border-gray-600 text-white' : ''}`}
                            >
                              {opt.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <Button 
                      onClick={() => calculatePunnettSquare()} 
                      className={`w-full text-base py-6 font-bold shadow-xl transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
                        !state.isCrossed 
                          ? 'bg-gradient-to-r from-amber-500 via-purple-600 to-pink-600 hover:from-amber-600 hover:to-pink-700 ring-4 ring-amber-400/40 animate-pulse text-white' 
                          : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white active:scale-95'
                      }`}
                    >
                      <Shuffle className="w-5 h-5 ml-2" />
                      <span>إجراء التهجين</span>
                      {!state.isCrossed && (
                        <Badge className="mr-2 bg-yellow-400 text-black text-xs font-bold hover:bg-yellow-400">
                          تغييرات بانتظار التطبيق ⚡
                        </Badge>
                      )}
                    </Button>
                  </motion.div>
                )}
              </Card>

              <Card className={`p-6 ${isDarkMode ? 'bg-gray-900/70 border-purple-500/30 backdrop-blur-sm' : 'bg-white'}`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className={`text-xl font-bold ${isDarkMode ? 'text-white' : ''}`}>
                    📊 مربع بانيت والنتائج
                  </h3>
                  {state.isCrossed ? (
                    <Badge className="bg-emerald-600/30 text-emerald-400 border-emerald-500/40">
                      ✅ تم التهجين بنجاح
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-600/30 text-amber-400 border-amber-500/40 animate-pulse">
                      ⚡ بانتظار إجراء التهجين
                    </Badge>
                  )}
                </div>
                
                {currentTrait && state.punnettGrid && state.punnettGrid.length > 0 && (
                  <>
                    <PunnettSquareVisual
                      parent1Gametes={state.parent1Gametes || state.parent1.genotype}
                      parent2Gametes={state.parent2Gametes || state.parent2.genotype}
                      grid={state.punnettGrid}
                      isDarkMode={isDarkMode}
                      currentTrait={currentTrait}
                      crossCount={state.crossCount || 1}
                    />

                    {/* Results Charts */}
                    <div className="mt-6 space-y-6">
                      {/* Genotypic Ratios */}
                      <div className="space-y-3">
                        <h4 className="text-white font-bold flex items-center gap-2">
                          <span>📈</span>
                          <span>النسب الجينية المتوقعة (Genotypes):</span>
                        </h4>
                        <div className="space-y-2">
                          {genotypeRatios.map((ratio, i) => (
                            <div key={`geno-${state.crossCount}-${ratio.genotype}`} className="flex items-center gap-3 bg-gray-800/40 p-2 rounded-lg border border-gray-700/40">
                              <Badge variant="outline" className="w-16 justify-center font-bold text-base bg-purple-950/50 border-purple-500/40 text-purple-300">
                                {ratio.genotype}
                              </Badge>
                              <div className="flex-1">
                                <div className="flex justify-between text-xs text-gray-400 mb-1">
                                  <span>{ratio.phenotype}</span>
                                  <span className="font-bold text-gray-200">{ratio.probability}%</span>
                                </div>
                                <div className="h-3 bg-gray-700/60 rounded-full overflow-hidden">
                                  <motion.div
                                    key={`bar-geno-${state.crossCount}-${ratio.genotype}`}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(ratio.count / 4) * 100}%` }}
                                    transition={{ delay: i * 0.1, duration: 0.5, ease: 'easeOut' }}
                                    className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                                  />
                                </div>
                              </div>
                              <span className="text-white font-bold text-sm w-12 text-center bg-gray-700/50 py-1 rounded">
                                {ratio.count}/4
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Phenotypic Ratios */}
                      <div className="space-y-3 pt-3 border-t border-gray-700/50">
                        <h4 className="text-white font-bold flex items-center gap-2">
                          <span>👁️</span>
                          <span>النسب الشكلية / المظهرية المتوقعة (Phenotypes):</span>
                        </h4>
                        <div className="space-y-2">
                          {phenotypeRatios.map((ratio, i) => (
                            <div key={`pheno-${state.crossCount}-${ratio.phenotype}`} className="flex items-center gap-3 bg-gray-800/40 p-2 rounded-lg border border-gray-700/40">
                              <Badge 
                                variant="outline" 
                                className={`w-28 justify-center font-bold text-xs truncate px-1 py-1 ${
                                  ratio.isDominant 
                                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300' 
                                    : 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                                }`}
                              >
                                {ratio.phenotype}
                              </Badge>
                              <div className="flex-1">
                                <div className="flex justify-between text-xs text-gray-400 mb-1">
                                  <span>{ratio.isDominant ? 'صفة سائدة' : 'صفة متنحية'}</span>
                                  <span className="font-bold text-gray-200">{ratio.probability}%</span>
                                </div>
                                <div className="h-3 bg-gray-700/60 rounded-full overflow-hidden">
                                  <motion.div
                                    key={`bar-pheno-${state.crossCount}-${ratio.phenotype}`}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(ratio.count / 4) * 100}%` }}
                                    transition={{ delay: i * 0.1 + 0.2, duration: 0.5, ease: 'easeOut' }}
                                    className={`h-full ${
                                      ratio.isDominant
                                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                                        : 'bg-gradient-to-r from-amber-500 to-orange-500'
                                    }`}
                                  />
                                </div>
                              </div>
                              <span className="text-white font-bold text-sm w-12 text-center bg-gray-700/50 py-1 rounded">
                                {ratio.count}/4
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </Card>
          </div>
        </TabsContent>

        {/* DNA Replication Tab */}
        <TabsContent value="dna">
          <Card className={`p-6 ${isDarkMode ? 'bg-gray-900/70 border-blue-500/30 backdrop-blur-sm' : 'bg-white'}`}>
            <h3 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : ''}`}>
              🧬 محاكاة تضاعف الـ DNA المرئية
            </h3>

            <DNAHelix
              sequence={dnaSequenceString.split('')}
              isReplicating={state.isReplicating}
              replicationProgress={replicationProgress}
            />

            {state.isReplicating && (
              <div className="mt-4">
                <div className="flex justify-between text-sm text-gray-400 mb-1">
                  <span>تقدم التضاعف</span>
                  <span>{Math.round(replicationProgress)}%</span>
                </div>
                <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 via-cyan-500 to-green-500"
                    style={{ width: `${replicationProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <Button onClick={() => generateNewDNASequence(20)} className="bg-blue-600 hover:bg-blue-700">
                <Dna className="w-4 h-4 ml-2" />
                تسلسل جديد
              </Button>
              {!state.isReplicating ? (
                <Button onClick={startReplication} className="bg-gradient-to-r from-green-600 to-emerald-600">
                  <Play className="w-4 h-4 ml-2" />
                  بدء التضاعف
                </Button>
              ) : (
                <Button onClick={stopReplication} className="bg-red-600 hover:bg-red-700">
                  إيقاف
                </Button>
              )}
            </div>

            <div className={`mt-6 p-4 rounded-xl ${isDarkMode ? 'bg-gray-800/50' : 'bg-blue-50'}`}>
              <h4 className="text-white font-bold mb-3">📚 قواعد الارتباط:</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(baseColors).map(([base, color]) => (
                  <div key={base} className="flex items-center gap-2 bg-gray-700/50 rounded-lg p-2">
                    <div className="w-8 h-8 rounded flex items-center justify-center text-white font-bold" style={{ backgroundColor: color }}>
                      {base}
                    </div>
                    <span className="text-white">↔</span>
                    <div className="w-8 h-8 rounded flex items-center justify-center text-white font-bold" 
                      style={{ backgroundColor: baseColors[base === 'A' ? 'T' : base === 'T' ? 'A' : base === 'G' ? 'C' : 'G'] }}>
                      {base === 'A' ? 'T' : base === 'T' ? 'A' : base === 'G' ? 'C' : 'G'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Mutations Tab */}
        <TabsContent value="mutations">
          <Card className={`p-6 ${isDarkMode ? 'bg-gray-900/70 border-red-500/30 backdrop-blur-sm' : 'bg-white'}`}>
            <h3 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-white' : ''}`}>
              ⚡ محاكاة الطفرات الجينية
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
              {MUTATION_TYPES.map((mutation) => (
                <motion.button
                  key={mutation.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => applyMutation(mutation.id)}
                  className="p-4 rounded-xl border-2 text-right transition-all border-gray-600 bg-gray-800/50 hover:border-red-500/50"
                >
                  <div className="text-2xl mb-2">
                    {mutation.id === 'substitution' ? '🔄' : mutation.id === 'deletion' ? '❌' : '➕'}
                  </div>
                  <h4 className="text-white font-bold">{mutation.nameAr}</h4>
                  <p className="text-gray-400 text-sm mt-1">{mutation.description}</p>
                </motion.button>
              ))}
            </div>

            {mutationComparison && state.mutationType && (
              <MutationVisual
                original={mutationComparison.original.split('')}
                mutated={mutationComparison.mutated.split('')}
                mutationType={state.mutationType}
                isDarkMode={isDarkMode}
              />
            )}

              <Button onClick={resetMutation} variant="outline" className="mt-4">
                <RotateCcw className="w-4 h-4 ml-2" />
                إعادة تعيين
              </Button>
            </Card>
          </TabsContent>

          {/* Quiz Tab */}
          <TabsContent value="quiz">
            <QuizSection
              questions={GENETICS_QUIZ_QUESTIONS}
              title="اختبر معلوماتك – اختبار الفهم"
              roundSize={GENETICS_QUIZ_QUESTIONS.length}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default GeneticsLabSimulation;
