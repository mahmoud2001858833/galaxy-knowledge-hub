
import React from 'react';
import { motion } from 'framer-motion';
import { Zap, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { autoDistributeElectrons, reorganizeParticles } from '@/utils/atomCalculations';
import type { AtomData, Particle } from '@/types/atom';

interface AdvancedControlsProps {
  atomData: AtomData;
  particles: Particle[];
  onParticlesChange: (particles: Particle[]) => void;
}

export const AdvancedControls: React.FC<AdvancedControlsProps> = ({
  atomData,
  particles,
  onParticlesChange
}) => {
  // التوزيع التلقائي للعنصر الحالي (يضبط النيوترونات والإلكترونات للنظير المستقر المتعادل)
  const handleAutoDistribute = () => {
    if (atomData.protons > 0) {
      const newParticles = autoDistributeElectrons(atomData.protons);
      onParticlesChange(newParticles);
    }
  };

  // إعادة توزيع الإلكترونات فقط مع الحفاظ الكامل على عدد الإلكترونات حتى لو كان عدد البروتونات صفراً أو كان الأيون سالباً
  const handleRedistributeElectrons = () => {
    const nucleons = particles.filter(p => p.type === 'proton' || p.type === 'neutron');
    const existingElectrons = particles.filter(p => p.type === 'electron');

    if (existingElectrons.length === 0) return;

    const reorganized = reorganizeParticles([...nucleons, ...existingElectrons]);
    const redistributedElectrons = reorganized.filter(p => p.type === 'electron');

    onParticlesChange([...nucleons, ...redistributedElectrons]);
  };

  return (
    <Card className="bg-card border-border text-foreground shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
          <Zap className="w-5 h-5 text-primary" />
          التحكم المتقدم
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* حالة التوزيع */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50 border border-border">
          <span className="text-sm font-medium text-muted-foreground">حالة التوزيع:</span>
          <Badge
            variant={atomData.isValid ? 'default' : 'destructive'}
            className={atomData.isValid ? 'bg-success text-white border-0 font-bold' : 'font-bold'}
          >
            {atomData.isValid ? (
              <>
                <CheckCircle className="w-3 h-3 ml-1" />
                صحيح
              </>
            ) : (
              <>
                <AlertTriangle className="w-3 h-3 ml-1" />
                يحتاج مراجعة
              </>
            )}
          </Badge>
        </div>

        {/* التحذيرات */}
        {atomData.warnings.length > 0 && (
          <Alert className="bg-warning/10 border-warning/40 text-foreground">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <AlertDescription className="text-foreground">
              <div className="font-bold mb-1 text-warning">تحذيرات:</div>
              <ul className="text-xs space-y-1 text-muted-foreground">
                {atomData.warnings.map((warning, index) => (
                  <li key={index}>• {warning}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* أزرار التحكم */}
        <div className="space-y-2">
          <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
            <Button
              onClick={handleAutoDistribute}
              disabled={atomData.protons === 0}
              className="w-full font-bold bg-gradient-to-r from-brand-from to-brand-to text-white disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4 ml-2" />
              <span>توزيع تلقائي للعنصر ({atomData.symbol})</span>
            </Button>
          </motion.div>

          <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
            <Button
              onClick={handleRedistributeElectrons}
              disabled={atomData.electrons === 0}
              variant="outline"
              className="w-full font-bold border-border text-foreground hover:bg-muted disabled:opacity-50"
            >
              <Zap className="w-4 h-4 ml-2 text-primary" />
              <span>إعادة توزيع الإلكترونات فقط</span>
            </Button>
          </motion.div>
        </div>

        {/* معلومات سريعة */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-destructive/10 border border-destructive/30">
            <div className="font-bold text-destructive">البروتونات</div>
            <div className="font-mono font-bold text-sm mt-0.5 text-foreground">{atomData.protons}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-muted/60 border border-border">
            <div className="font-bold text-muted-foreground">النيوترونات</div>
            <div className="font-mono font-bold text-sm mt-0.5 text-foreground">{atomData.neutrons}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/30">
            <div className="font-bold text-primary">الإلكترونات</div>
            <div className="font-mono font-bold text-sm mt-0.5 text-foreground">{atomData.electrons}</div>
          </div>
          <div
            className={`p-2.5 rounded-xl border ${
              atomData.charge === 0
                ? 'bg-success/10 border-success/30'
                : 'bg-warning/10 border-warning/30'
            }`}
          >
            <div className={`font-bold ${atomData.charge === 0 ? 'text-success' : 'text-warning'}`}>
              الشحنة
            </div>
            <div className="font-mono font-bold text-sm mt-0.5 text-foreground">
              {atomData.charge > 0 ? `+${atomData.charge}` : atomData.charge}
            </div>
          </div>
        </div>

        {/* نصائح علمية */}
        <div className="p-3 rounded-xl bg-accent/50 border border-border">
          <div className="font-bold text-xs mb-2 text-foreground">قواعد التوزيع الإلكتروني (2n²):</div>
          <ul className="text-xs space-y-1 text-muted-foreground">
            <li>• المستوى الأول (K) يتسع لـ 2 إلكترون</li>
            <li>• المستوى الثاني (L) يتسع لـ 8 إلكترونات</li>
            <li>• المستوى الثالث (M) يتسع لـ 18 إلكتروناً</li>
            <li>• في الذرة المتعادلة: عدد البروتونات = عدد الإلكترونات</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
