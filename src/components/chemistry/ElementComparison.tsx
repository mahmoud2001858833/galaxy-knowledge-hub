
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, ArrowRight, Zap, Target, Atom, Activity, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { completePeriodicElements } from '@/data/complete-periodic-elements';
import { Element } from '@/types/periodic-table';

const ElementComparison = () => {
  const [element1, setElement1] = useState<Element | null>(null);
  const [element2, setElement2] = useState<Element | null>(null);
  const [searchTerm1, setSearchTerm1] = useState('');
  const [searchTerm2, setSearchTerm2] = useState('');
  const [comparisonProperty, setComparisonProperty] = useState<string>('electronegativity');

  const filteredElements1 = completePeriodicElements.filter(el => 
    el.name.toLowerCase().includes(searchTerm1.toLowerCase()) || 
    el.symbol.toLowerCase().includes(searchTerm1.toLowerCase())
  ).slice(0, 5);

  const filteredElements2 = completePeriodicElements.filter(el => 
    el.name.toLowerCase().includes(searchTerm2.toLowerCase()) || 
    el.symbol.toLowerCase().includes(searchTerm2.toLowerCase())
  ).slice(0, 5);

  const compareElements = () => {
    if (!element1 || !element2) return null;

    const getPropertyValue = (element: Element, property: string) => {
      switch (property) {
        case 'electronegativity':
          return element.electronegativity || 0;
        case 'ionization_energy':
          return element.ionization_energy || 0;
        case 'electron_affinity':
          return element.electron_affinity || 0;
        case 'atomic_radius':
          return element.atomic_radius || 0;
        case 'melting_point':
          return element.melting_point || 0;
        case 'boiling_point':
          return element.boiling_point || 0;
        case 'density':
          return element.density || 0;
        case 'atomic_mass':
          return element.atomic_mass || 0;
        case 'reactivity':
          // تقدير النشاط بناءً على المجموعة والدورة
          if (element.group === 1) return (8 - element.period);
          if (element.group === 2) return (7 - element.period);
          if (element.group === 17) return (9 - element.period);
          if (element.group === 18) return 0;
          return 3;
        default:
          return 0;
      }
    };

    const value1 = getPropertyValue(element1, comparisonProperty);
    const value2 = getPropertyValue(element2, comparisonProperty);

    let result = '';
    let description = '';
    
    if (comparisonProperty === 'atomic_radius') {
      result = value1 > value2 ? `${element1.name} أكبر` : value1 < value2 ? `${element2.name} أكبر` : 'متساويان';
      description = 'نصف القطر الذري يقل عبر الدورة ويزيد أسفل المجموعة';
    } else if (comparisonProperty === 'reactivity') {
      result = value1 > value2 ? `${element1.name} أنشط` : value1 < value2 ? `${element2.name} أنشط` : 'متساويان في النشاط';
      description = 'النشاط يزيد أسفل المجموعة للفلزات ويقل للافلزات';
    } else {
      result = value1 > value2 ? `${element1.name} أعلى` : value1 < value2 ? `${element2.name} أعلى` : 'متساويان';
      description = 'القيم تتغير حسب الموقع في الجدول الدوري';
    }

    return { result, value1, value2, description };
  };

  const getPropertyIcon = (property: string) => {
    switch (property) {
      case 'electronegativity': return <Zap className="h-5 w-5" />;
      case 'ionization_energy': return <Target className="h-5 w-5" />;
      case 'electron_affinity': return <Activity className="h-5 w-5" />;
      case 'atomic_radius': return <Atom className="h-5 w-5" />;
      case 'reactivity': return <Activity className="h-5 w-5" />;
      case 'melting_point': return <TrendingUp className="h-5 w-5" />;
      case 'boiling_point': return <TrendingUp className="h-5 w-5" />;
      case 'density': return <Atom className="h-5 w-5" />;
      case 'atomic_mass': return <Atom className="h-5 w-5" />;
      default: return <Atom className="h-5 w-5" />;
    }
  };

  const getPropertyUnit = (property: string) => {
    switch (property) {
      case 'electronegativity': return '';
      case 'ionization_energy': return 'kJ/mol';
      case 'electron_affinity': return 'kJ/mol';
      case 'atomic_radius': return 'pm';
      case 'melting_point': return '°C';
      case 'boiling_point': return '°C';
      case 'density': return 'g/cm³';
      case 'atomic_mass': return 'u';
      case 'reactivity': return '';
      default: return '';
    }
  };

  const comparison = compareElements();

  return (
    <div className="space-y-8">
      <Card className="bg-card border-border shadow-sm rounded-3xl overflow-hidden">
        <CardHeader className="bg-secondary/60 border-b border-border">
          <CardTitle className="text-card-foreground flex items-center gap-3 text-2xl">
            <Target className="h-7 w-7 text-primary" />
            مقارنة العناصر المتقدمة
          </CardTitle>
          <p className="text-muted-foreground mt-2">قارن بين خصائص العناصر الكيميائية المختلفة</p>
        </CardHeader>
        <CardContent className="space-y-8 p-6 sm:p-8">
          {/* اختيار الخاصية للمقارنة */}
          <div>
            <label className="text-foreground text-lg mb-3 block font-semibold">اختر الخاصية للمقارنة</label>
            <Select value={comparisonProperty} onValueChange={setComparisonProperty}>
              <SelectTrigger className="bg-background border-border text-foreground text-lg p-6 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground">
                <SelectItem value="electronegativity">السالبية الكهربائية</SelectItem>
                <SelectItem value="ionization_energy">طاقة التأين</SelectItem>
                <SelectItem value="electron_affinity">الألفة الإلكترونية</SelectItem>
                <SelectItem value="atomic_radius">نصف القطر الذري</SelectItem>
                <SelectItem value="melting_point">نقطة الانصهار</SelectItem>
                <SelectItem value="boiling_point">نقطة الغليان</SelectItem>
                <SelectItem value="density">الكثافة</SelectItem>
                <SelectItem value="atomic_mass">الكتلة الذرية</SelectItem>
                <SelectItem value="reactivity">النشاط الكيميائي</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
            {/* العنصر الأول */}
            <div className="space-y-4">
              <label className="text-foreground text-lg font-semibold">العنصر الأول</label>
              <div className="relative">
                <Input
                  placeholder="ابحث عن عنصر..."
                  value={searchTerm1}
                  onChange={(e) => setSearchTerm1(e.target.value)}
                  className="bg-background border-border text-foreground pl-12 text-lg p-6 rounded-2xl"
                />
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-primary" />
              </div>
              
              {searchTerm1 && filteredElements1.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto bg-secondary border border-border rounded-2xl p-2">
                  {filteredElements1.map((el) => (
                    <Button
                      key={el.symbol}
                      variant="ghost"
                      className="w-full justify-start text-foreground hover:bg-accent p-4 rounded-xl"
                      onClick={() => {
                        setElement1(el);
                        setSearchTerm1('');
                      }}
                    >
                      <span className="font-bold ml-3 text-primary">{el.symbol}</span>
                      <span>{el.name}</span>
                      <span className="text-muted-foreground mr-auto">#{el.atomic_number}</span>
                    </Button>
                  ))}
                </div>
              )}

              {element1 && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="p-6 rounded-2xl border"
                  style={{
                    backgroundColor: 'hsl(var(--chart-1) / 0.12)',
                    borderColor: 'hsl(var(--chart-1) / 0.4)',
                  }}
                >
                  <div className="text-center">
                    <div className="text-4xl font-bold text-foreground mb-2">{element1.symbol}</div>
                    <div className="text-primary text-xl font-semibold">{element1.name}</div>
                    <div className="text-muted-foreground text-lg mt-1">العدد الذري: {element1.atomic_number}</div>
                    <div className="text-muted-foreground text-sm mt-2">المجموعة {element1.group} • الدورة {element1.period}</div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* السهم والنتيجة */}
            <div className="flex flex-col items-center justify-center space-y-6">
              <div className="flex items-center gap-4">
                <ArrowRight className="h-8 w-8 text-primary" />
                <div className="text-2xl font-bold text-foreground">VS</div>
                <ArrowRight className="h-8 w-8 text-primary rotate-180" />
              </div>
              
              {comparison && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center p-6 bg-success/10 rounded-2xl border border-success/30 min-w-[280px]"
                >
                  <div className="flex items-center justify-center mb-3 text-success">
                    {getPropertyIcon(comparisonProperty)}
                    <span className="text-foreground font-bold mr-3 text-lg">{comparison.result}</span>
                  </div>
                  <div className="text-sm text-foreground space-y-1">
                    <div>{element1?.name}: <span className="font-semibold">{comparison.value1} {getPropertyUnit(comparisonProperty)}</span></div>
                    <div>{element2?.name}: <span className="font-semibold">{comparison.value2} {getPropertyUnit(comparisonProperty)}</span></div>
                  </div>
                  <div className="text-xs text-success mt-3 italic">
                    {comparison.description}
                  </div>
                </motion.div>
              )}
            </div>

            {/* العنصر الثاني */}
            <div className="space-y-4">
              <label className="text-foreground text-lg font-semibold">العنصر الثاني</label>
              <div className="relative">
                <Input
                  placeholder="ابحث عن عنصر..."
                  value={searchTerm2}
                  onChange={(e) => setSearchTerm2(e.target.value)}
                  className="bg-background border-border text-foreground pl-12 text-lg p-6 rounded-2xl"
                />
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-primary" />
              </div>
              
              {searchTerm2 && filteredElements2.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto bg-secondary border border-border rounded-2xl p-2">
                  {filteredElements2.map((el) => (
                    <Button
                      key={el.symbol}
                      variant="ghost"
                      className="w-full justify-start text-foreground hover:bg-accent p-4 rounded-xl"
                      onClick={() => {
                        setElement2(el);
                        setSearchTerm2('');
                      }}
                    >
                      <span className="font-bold ml-3" style={{ color: 'hsl(var(--chart-4))' }}>{el.symbol}</span>
                      <span>{el.name}</span>
                      <span className="text-muted-foreground mr-auto">#{el.atomic_number}</span>
                    </Button>
                  ))}
                </div>
              )}

              {element2 && (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="p-6 rounded-2xl border"
                  style={{
                    backgroundColor: 'hsl(var(--chart-4) / 0.12)',
                    borderColor: 'hsl(var(--chart-4) / 0.4)',
                  }}
                >
                  <div className="text-center">
                    <div className="text-4xl font-bold text-foreground mb-2">{element2.symbol}</div>
                    <div className="text-xl font-semibold" style={{ color: 'hsl(var(--chart-4))' }}>{element2.name}</div>
                    <div className="text-muted-foreground text-lg mt-1">العدد الذري: {element2.atomic_number}</div>
                    <div className="text-muted-foreground text-sm mt-2">المجموعة {element2.group} • الدورة {element2.period}</div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          {/* معلومات إضافية عن الخاصية المختارة */}
          <div className="mt-8 p-6 bg-secondary rounded-2xl border border-border">
            <h3 className="text-foreground font-bold text-lg mb-3 flex items-center">
              {getPropertyIcon(comparisonProperty)}
              <span className="mr-2">معلومات عن {comparisonProperty === 'electronegativity' ? 'السالبية الكهربائية' : 
                comparisonProperty === 'ionization_energy' ? 'طاقة التأين' :
                comparisonProperty === 'atomic_radius' ? 'نصف القطر الذري' :
                comparisonProperty === 'reactivity' ? 'النشاط الكيميائي' :
                comparisonProperty === 'melting_point' ? 'نقطة الانصهار' :
                comparisonProperty === 'boiling_point' ? 'نقطة الغليان' :
                comparisonProperty === 'density' ? 'الكثافة' :
                comparisonProperty === 'atomic_mass' ? 'الكتلة الذرية' : 'الخاصية'}</span>
            </h3>
            <p className="text-muted-foreground leading-relaxed">
              {comparisonProperty === 'electronegativity' && 'السالبية الكهربائية تقيس قدرة الذرة على جذب الإلكترونات في الرابطة الكيميائية. تزيد عبر الدورة وتقل أسفل المجموعة.'}
              {comparisonProperty === 'ionization_energy' && 'طاقة التأين هي الطاقة المطلوبة لإزالة إلكترون من الذرة في حالتها الغازية. تزيد عبر الدورة وتقل أسفل المجموعة.'}
              {comparisonProperty === 'atomic_radius' && 'نصف القطر الذري يقيس حجم الذرة. يقل عبر الدورة بسبب زيادة الشحنة النووية ويزيد أسفل المجموعة بسبب إضافة مستويات طاقة جديدة.'}
              {comparisonProperty === 'reactivity' && 'النشاط الكيميائي يقيس ميل العنصر للتفاعل الكيميائي. يزيد أسفل المجموعة للفلزات ويقل للافلزات.'}
              {comparisonProperty === 'melting_point' && 'نقطة الانصهار هي درجة الحرارة التي يتحول فيها العنصر من الحالة الصلبة إلى السائلة.'}
              {comparisonProperty === 'boiling_point' && 'نقطة الغليان هي درجة الحرارة التي يتحول فيها العنصر من الحالة السائلة إلى الغازية.'}
              {comparisonProperty === 'density' && 'الكثافة تقيس كتلة المادة لكل وحدة حجم. تختلف حسب التركيب الذري والبنية البلورية.'}
              {comparisonProperty === 'atomic_mass' && 'الكتلة الذرية هي متوسط كتلة ذرات العنصر مقيسة بوحدة الكتلة الذرية الموحدة.'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ElementComparison;
