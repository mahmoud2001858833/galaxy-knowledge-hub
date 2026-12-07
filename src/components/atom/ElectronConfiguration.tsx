
import React from 'react';
import { Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { AtomData } from '@/types/atom';

interface ElectronConfigurationProps {
  atomData: AtomData;
}

export const ElectronConfiguration: React.FC<ElectronConfigurationProps> = ({ atomData }) => {
  return (
    <Card className="bg-card border-border text-foreground shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
          <Zap className="w-5 h-5 text-primary" />
          التوزيع الإلكتروني
        </CardTitle>
      </CardHeader>
      <CardContent>
        {atomData.electronConfiguration ? (
          <div className="p-3 bg-muted/50 rounded-xl border border-border" dir="ltr">
            <div className="text-sm font-mono font-semibold text-foreground text-center">
              {atomData.electronConfiguration}
            </div>
          </div>
        ) : (
          <div className="text-center text-muted-foreground text-sm py-2">
            لا توجد إلكترونات لعرض التوزيع
          </div>
        )}
      </CardContent>
    </Card>
  );
};
