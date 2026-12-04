
import React from 'react';
import { motion } from 'framer-motion';
import { Zap, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { autoDistributeElectrons } from '@/utils/atomCalculations';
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
  // التوزيع التلقائي للعنصر الحالي
  const handleAutoDistribute = () => {
    if (atomData.protons > 0) {
      const newParticles = autoDistributeElectrons(atomData.protons);
      onParticlesChange(newParticles);
    }
  };

  // إعادة توزيع الإلكترونات فقط
  const handleRedistributeElectrons = () => {
    const nucleons = particles.filter(p => p.type === 'proton' || p.type === 'neutron');
    const electronCount = particles.filter(p => p.type === 'electron').length;
    
    // إنشاء إلكترونات جديدة بالتوزيع الصحيح
    const newElectrons: Particle[] = [];
    for (let i = 0; i < electronCount; i++) {
      const electron: Particle = {
        id: `electron-${Date.now()}-${i}`,
        type: 'electron',
        x: 0,
        y: 0,
        orbitalLevel: 0,
        angle: 0,
        isLocked: false
      };
      newElectrons.push(electron);
    }
    
    // دمج النوكليونات مع الإلكترونات الجديدة وإعادة التنظيم
    const allParticles = [...nucleons, ...newElectrons];
    const reorganizedParticles = autoDistributeElectrons(atomData.protons);
    
    // الحفاظ على النوكليونات الحالية وإضافة الإلكترونات المعاد توزيعها
    const finalParticles = [
      ...nucleons,
      ...reorganizedParticles.filter(p => p.type === 'electron').slice(0, electronCount)
    ];
    
    onParticlesChange(finalParticles);
  };

  return (
    <Card
      data-preserve-dark
      className="backdrop-blur-md"
      style={{
        background: 'linear-gradient(180deg, #1E293B 0%, #1E293B 100%)',
        border: '1.5px solid rgba(56, 189, 248, 0.45)',
        color: '#FFFFFF',
      }}
    >
      <CardHeader>
        <CardTitle className="flex items-center" style={{ color: '#67E8F9' }}>
          <Zap className="w-5 h-5 mr-2" style={{ color: '#38BDF8' }} />
          التحكم المتقدم
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        
        {/* حالة التوزيع */}
        <div
          className="flex items-center justify-between p-3 rounded-lg"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(148, 163, 184, 0.3)' }}
        >
          <span className="text-sm font-medium" style={{ color: '#E2E8F0' }}>حالة التوزيع:</span>
          <Badge
            variant={atomData.isValid ? "default" : "destructive"}
            className="border-0 font-bold"
            style={{
              backgroundColor: atomData.isValid ? '#16A34A' : '#DC2626',
              color: '#FFFFFF',
            }}
          >
            {atomData.isValid ? (
              <>
                <CheckCircle className="w-3 h-3 mr-1" style={{ color: '#FFFFFF' }} />
                صحيح
              </>
            ) : (
              <>
                <AlertTriangle className="w-3 h-3 mr-1" style={{ color: '#FFFFFF' }} />
                خاطئ
              </>
            )}
          </Badge>
        </div>

        {/* التحذيرات */}
        {atomData.warnings.length > 0 && (
          <Alert style={{ backgroundColor: 'rgba(133, 77, 14, 0.35)', border: '1px solid #FACC15' }}>
            <AlertTriangle className="h-4 w-4" style={{ color: '#FACC15' }} />
            <AlertDescription style={{ color: '#FEF08A' }}>
              <div className="font-bold mb-1" style={{ color: '#FACC15' }}>تحذيرات:</div>
              <ul className="text-xs space-y-1">
                {atomData.warnings.map((warning, index) => (
                  <li key={index}>• {warning}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* أزرار التحكم */}
        <div className="space-y-2">
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              onClick={handleAutoDistribute}
              disabled={atomData.protons === 0}
              className="w-full font-bold transition-all hover:brightness-110 disabled:opacity-50"
              style={{
                backgroundColor: '#16A34A',
                color: '#FFFFFF',
                border: '1.5px solid #86EFAC',
              }}
            >
              <RefreshCw className="w-4 h-4 mr-2" style={{ color: '#FFFFFF' }} />
              <span style={{ color: '#FFFFFF' }}>توزيع تلقائي للعنصر ({atomData.symbol})</span>
            </Button>
          </motion.div>

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Button
              onClick={handleRedistributeElectrons}
              disabled={atomData.electrons === 0}
              className="w-full font-bold transition-all hover:brightness-115 disabled:opacity-50"
              style={{
                backgroundColor: '#1D4ED8',
                color: '#FFFFFF',
                border: '1.5px solid #93C5FD',
              }}
            >
              <Zap className="w-4 h-4 mr-2" style={{ color: '#FFFFFF' }} />
              <span style={{ color: '#FFFFFF' }}>إعادة توزيع الإلكترونات فقط</span>
            </Button>
          </motion.div>
        </div>

        {/* معلومات سريعة */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'rgba(127, 29, 29, 0.35)', border: '1px solid rgba(248, 113, 113, 0.45)' }}>
            <div className="font-bold" style={{ color: '#FECACA' }}>البروتونات</div>
            <div className="font-mono font-bold text-sm mt-0.5" style={{ color: '#FFFFFF' }}>{atomData.protons}</div>
          </div>
          <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'rgba(51, 65, 85, 0.5)', border: '1px solid rgba(148, 163, 184, 0.45)' }}>
            <div className="font-bold" style={{ color: '#E2E8F0' }}>النيوترونات</div>
            <div className="font-mono font-bold text-sm mt-0.5" style={{ color: '#FFFFFF' }}>{atomData.neutrons}</div>
          </div>
          <div className="p-2.5 rounded-lg" style={{ backgroundColor: 'rgba(30, 58, 138, 0.45)', border: '1px solid rgba(96, 165, 250, 0.5)' }}>
            <div className="font-bold" style={{ color: '#BFDBFE' }}>الإلكترونات</div>
            <div className="font-mono font-bold text-sm mt-0.5" style={{ color: '#FFFFFF' }}>{atomData.electrons}</div>
          </div>
          <div
            className="p-2.5 rounded-lg"
            style={{
              backgroundColor: atomData.charge === 0 ? 'rgba(20, 83, 45, 0.4)' : 'rgba(127, 29, 29, 0.35)',
              border: atomData.charge === 0 ? '1px solid rgba(74, 222, 128, 0.5)' : '1px solid rgba(248, 113, 113, 0.5)',
            }}
          >
            <div className="font-bold" style={{ color: atomData.charge === 0 ? '#86EFAC' : '#FECACA' }}>
              الشحنة
            </div>
            <div className="font-mono font-bold text-sm mt-0.5" style={{ color: '#FFFFFF' }}>
              {atomData.charge > 0 ? `+${atomData.charge}` : atomData.charge}
            </div>
          </div>
        </div>

        {/* نصائح */}
        <div
          className="p-3 rounded-lg"
          style={{ backgroundColor: 'rgba(88, 28, 135, 0.32)', border: '1px solid rgba(192, 132, 252, 0.45)' }}
        >
          <div className="font-bold text-xs mb-2" style={{ color: '#E9D5FF' }}>💡 نصائح:</div>
          <ul className="text-xs space-y-1" style={{ color: '#F3E8FF' }}>
            <li>• المستوى الأول يتسع لـ 2 إلكترون</li>
            <li>• المستوى الثاني يتسع لـ 8 إلكترونات</li>
            <li>• المستوى الثالث يتسع لـ 18 إلكترون</li>
            <li>• عدد البروتونات = عدد الإلكترونات (ذرة متعادلة)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
