
import React from 'react';
import { Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import type { AtomData } from '@/types/atom';

interface AtomInfoProps {
  atomData: AtomData;
  onShowElementInfo: () => void;
}

export const AtomInfo: React.FC<AtomInfoProps> = ({ atomData, onShowElementInfo }) => {
  return (
    <Card className="bg-card border-border text-foreground shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
          <Info className="w-5 h-5 text-primary" />
          العنصر المُمثّل
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-center mb-4">
          <motion.button
            type="button"
            disabled={atomData.protons === 0}
            className="text-6xl font-black text-foreground mb-2 cursor-pointer disabled:cursor-default bg-transparent border-0"
            onClick={onShowElementInfo}
            whileHover={atomData.protons > 0 ? { scale: 1.08 } : undefined}
            whileTap={atomData.protons > 0 ? { scale: 0.95 } : undefined}
            title={atomData.protons > 0 ? 'اضغط لعرض بطاقة العنصر' : undefined}
          >
            {atomData.symbol}
          </motion.button>
          <div className="text-lg font-semibold text-muted-foreground">{atomData.element}</div>
          <Badge
            variant={atomData.protons === 0 ? 'secondary' : atomData.isStable ? 'default' : 'destructive'}
            className={`mt-2 ${atomData.protons > 0 && atomData.isStable ? 'bg-success text-white border-0' : ''}`}
          >
            {atomData.protons === 0 ? 'لا توجد نواة' : atomData.isStable ? 'نواة مستقرة' : 'نظير غير مستقر (مشع)'}
          </Badge>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">العدد الذري (Z):</span>
            <Badge variant="outline" className="font-mono">{atomData.protons}</Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">العدد الكتلي (A):</span>
            <Badge variant="outline" className="font-mono">{atomData.massNumber}</Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">الشحنة الكهربائية:</span>
            <Badge
              variant={atomData.charge === 0 ? 'default' : 'destructive'}
              className={`font-mono ${atomData.charge === 0 ? 'bg-success text-white border-0' : ''}`}
            >
              {atomData.charge > 0 ? `+${atomData.charge}` : atomData.charge}
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
