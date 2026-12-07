
import React from 'react';
import { Plus, Minus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { AtomData } from '@/types/atom';

interface ParticleControlsProps {
  atomData: AtomData;
  onAddParticle: (type: 'proton' | 'neutron' | 'electron') => void;
  onRemoveParticle: (type: 'proton' | 'neutron' | 'electron') => void;
}

export const ParticleControls: React.FC<ParticleControlsProps> = ({
  atomData,
  onAddParticle,
  onRemoveParticle
}) => {
  return (
    <Card className="bg-card border-border text-foreground shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
          <Plus className="w-5 h-5 text-primary" />
          إضافة الجسيمات
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* البروتونات */}
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/30">
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold text-sm text-destructive">البروتونات (p⁺)</span>
            <Badge className="font-mono font-bold bg-destructive text-destructive-foreground border-0">
              {atomData.protons}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => onAddParticle('proton')}
              variant="destructive"
              size="sm"
              className="flex-1 text-xs font-bold"
            >
              <Plus className="w-4 h-4 ml-1" />
              <span>إضافة</span>
            </Button>
            <Button
              onClick={() => onRemoveParticle('proton')}
              disabled={atomData.protons === 0}
              variant="outline"
              size="sm"
              className="flex-1 text-xs font-bold border-border text-foreground hover:bg-muted disabled:opacity-45"
            >
              <Minus className="w-3.5 h-3.5 ml-1 text-destructive" />
              <span>حذف</span>
            </Button>
          </div>
        </div>

        {/* النيوترونات */}
        <div className="p-4 rounded-xl bg-muted/50 border border-border">
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold text-sm text-foreground">النيوترونات (n⁰)</span>
            <Badge variant="secondary" className="font-mono font-bold">
              {atomData.neutrons}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => onAddParticle('neutron')}
              variant="secondary"
              size="sm"
              className="flex-1 text-xs font-bold"
            >
              <Plus className="w-4 h-4 ml-1" />
              <span>إضافة</span>
            </Button>
            <Button
              onClick={() => onRemoveParticle('neutron')}
              disabled={atomData.neutrons === 0}
              variant="outline"
              size="sm"
              className="flex-1 text-xs font-bold border-border text-foreground hover:bg-muted disabled:opacity-45"
            >
              <Minus className="w-3.5 h-3.5 ml-1 text-muted-foreground" />
              <span>حذف</span>
            </Button>
          </div>
        </div>

        {/* الإلكترونات */}
        <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold text-sm text-primary">الإلكترونات (e⁻)</span>
            <Badge className="font-mono font-bold bg-primary text-primary-foreground border-0">
              {atomData.electrons}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => onAddParticle('electron')}
              size="sm"
              className="flex-1 text-xs font-bold bg-primary text-primary-foreground"
            >
              <Plus className="w-4 h-4 ml-1" />
              <span>إضافة</span>
            </Button>
            <Button
              onClick={() => onRemoveParticle('electron')}
              disabled={atomData.electrons === 0}
              variant="outline"
              size="sm"
              className="flex-1 text-xs font-bold border-border text-foreground hover:bg-muted disabled:opacity-45"
            >
              <Minus className="w-3.5 h-3.5 ml-1 text-primary" />
              <span>حذف</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
