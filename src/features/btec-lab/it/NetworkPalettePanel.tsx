import React from 'react';
import { Link2, MousePointer2, Plus, Scissors } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel } from '@/features/science-lab/LabKit';
import { DEVICE_LABELS, type DeviceKind, type LinkMedium } from './network-sim';

const PALETTE_KINDS: DeviceKind[] = [
  'pc',
  'laptop',
  'phone',
  'server',
  'printer',
  'switch',
  'router',
  'ap',
  'firewall',
  'cloud',
];

interface NetworkPalettePanelProps {
  tool: 'select' | 'connect' | 'cut';
  medium: LinkMedium;
  connectFromName: string | null;
  onToolChange: (t: 'select' | 'connect' | 'cut') => void;
  onMediumChange: (m: LinkMedium) => void;
  onAddDevice: (kind: DeviceKind) => void;
}

export const NetworkPalettePanel: React.FC<NetworkPalettePanelProps> = ({
  tool,
  medium,
  connectFromName,
  onToolChange,
  onMediumChange,
  onAddDevice,
}) => {
  return (
    <LabPanel title="أدوات البناء والأجهزة">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={tool === 'select' ? 'default' : 'outline'}
            onClick={() => onToolChange('select')}
            className="gap-1.5 text-xs"
          >
            <MousePointer2 className="h-3.5 w-3.5" />
            تحديد وتحريك
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tool === 'connect' ? 'default' : 'outline'}
            onClick={() => onToolChange('connect')}
            className="gap-1.5 text-xs"
          >
            <Link2 className="h-3.5 w-3.5" />
            ربط جهازين
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tool === 'cut' ? 'default' : 'outline'}
            onClick={() => onToolChange('cut')}
            className="gap-1.5 text-xs"
          >
            <Scissors className="h-3.5 w-3.5" />
            قطع / إطفاء
          </Button>
        </div>

        {tool === 'connect' && (
          <div className="space-y-1.5 rounded-xl border border-primary/30 bg-primary/5 p-2.5">
            <div className="text-[11px] font-bold text-primary">
              {connectFromName
                ? `اختر الجهاز الثاني للربط مع «${connectFromName}»`
                : 'اختر نوع الكابل ثم انقر على الجهاز الأول فالثاني:'}
            </div>
            <LabChoice
              label="نوع الكابل الجديد"
              value={medium}
              onChange={onMediumChange}
              options={[
                { id: 'copper', label: 'نحاسي' },
                { id: 'fibre', label: 'ألياف' },
                { id: 'wifi', label: 'لاسلكي' },
              ]}
            />
          </div>
        )}

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-muted-foreground">
            أضف جهازا (انقر للإضافة أو اسحب إلى المسرح)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {PALETTE_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', k)}
                onClick={() => onAddDevice(k)}
                className="flex items-center justify-between rounded-xl border border-border bg-background px-2.5 py-1.5 text-right text-xs font-bold text-foreground transition hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>{DEVICE_LABELS[k].ar}</span>
                <Plus className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </LabPanel>
  );
};
