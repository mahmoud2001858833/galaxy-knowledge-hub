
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
        <CardTitle className="flex items-center" style={{ color: '#6EE7B7' }}>
          <Plus className="w-5 h-5 mr-2" style={{ color: '#34D399' }} />
          إضافة الجسيمات
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* البروتونات */}
        <div
          className="p-4 rounded-xl"
          style={{
            backgroundColor: 'rgba(127, 29, 29, 0.38)',
            border: '1.5px solid rgba(248, 113, 113, 0.55)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold" style={{ color: '#FECACA' }}>البروتونات (P+)</span>
            <Badge
              className="font-mono font-bold border-0"
              style={{ backgroundColor: '#DC2626', color: '#FFFFFF' }}
            >
              {atomData.protons}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => onAddParticle('proton')}
              className="flex-1 text-xs font-bold shadow-md transition-all duration-150 hover:brightness-110 hover:scale-[1.02] active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                color: '#FFFFFF',
                fontWeight: 700,
                border: '1.5px solid #FCA5A5',
              }}
            >
              <Plus className="w-4 h-4 mr-1" style={{ color: '#FFFFFF' }} />
              <span style={{ color: '#FFFFFF', fontWeight: 700 }}>إضافة</span>
            </Button>
            <Button
              onClick={() => onRemoveParticle('proton')}
              disabled={atomData.protons === 0}
              variant="outline"
              className="flex-1 text-xs font-bold transition-all duration-150 hover:brightness-115 disabled:opacity-45"
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.78)',
                color: '#FFFFFF',
                border: '1.5px solid rgba(248, 113, 113, 0.65)',
              }}
            >
              <Minus className="w-3.5 h-3.5 mr-1" style={{ color: '#FCA5A5' }} />
              <span style={{ color: '#FFFFFF' }}>حذف</span>
            </Button>
          </div>
        </div>

        {/* النيوترونات */}
        <div
          className="p-4 rounded-xl"
          style={{
            backgroundColor: 'rgba(51, 65, 85, 0.45)',
            border: '1.5px solid rgba(148, 163, 184, 0.55)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold" style={{ color: '#E2E8F0' }}>النيوترونات (n°)</span>
            <Badge
              className="font-mono font-bold border-0"
              style={{ backgroundColor: '#475569', color: '#FFFFFF' }}
            >
              {atomData.neutrons}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => onAddParticle('neutron')}
              className="flex-1 text-xs font-bold shadow-md transition-all duration-150 hover:brightness-115 hover:scale-[1.02] active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, #475569 0%, #334155 100%)',
                color: '#FFFFFF',
                fontWeight: 700,
                border: '1.5px solid #CBD5E1',
              }}
            >
              <Plus className="w-4 h-4 mr-1" style={{ color: '#FFFFFF' }} />
              <span style={{ color: '#FFFFFF', fontWeight: 700 }}>إضافة</span>
            </Button>
            <Button
              onClick={() => onRemoveParticle('neutron')}
              disabled={atomData.neutrons === 0}
              variant="outline"
              className="flex-1 text-xs font-bold transition-all duration-150 hover:brightness-115 disabled:opacity-45"
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.78)',
                color: '#FFFFFF',
                border: '1.5px solid rgba(148, 163, 184, 0.65)',
              }}
            >
              <Minus className="w-3.5 h-3.5 mr-1" style={{ color: '#CBD5E1' }} />
              <span style={{ color: '#FFFFFF' }}>حذف</span>
            </Button>
          </div>
        </div>

        {/* الإلكترونات */}
        <div
          className="p-4 rounded-xl"
          style={{
            backgroundColor: 'rgba(30, 58, 138, 0.42)',
            border: '1.5px solid rgba(96, 165, 250, 0.65)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold" style={{ color: '#BFDBFE' }}>الإلكترونات (e-)</span>
            <Badge
              className="font-mono font-bold border-0"
              style={{ backgroundColor: '#2563EB', color: '#FFFFFF' }}
            >
              {atomData.electrons}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => onAddParticle('electron')}
              className="flex-1 text-xs font-bold shadow-lg transition-all duration-150 hover:brightness-110 hover:scale-[1.03] active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                color: '#FFFFFF',
                fontWeight: 700,
                border: '2px solid #93C5FD',
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.45)',
              }}
            >
              <Plus className="w-4 h-4 mr-1" style={{ color: '#FFFFFF' }} />
              <span style={{ color: '#FFFFFF', fontWeight: 700 }}>إضافة</span>
            </Button>
            <Button
              onClick={() => onRemoveParticle('electron')}
              disabled={atomData.electrons === 0}
              variant="outline"
              className="flex-1 text-xs font-bold transition-all duration-150 hover:brightness-115 disabled:opacity-45"
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.78)',
                color: '#FFFFFF',
                border: '1.5px solid rgba(96, 165, 250, 0.7)',
              }}
            >
              <Minus className="w-3.5 h-3.5 mr-1" style={{ color: '#93C5FD' }} />
              <span style={{ color: '#FFFFFF' }}>حذف</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
