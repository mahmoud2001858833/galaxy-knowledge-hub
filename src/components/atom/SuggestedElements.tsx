
import React from 'react';
import { Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { SUGGESTED_ELEMENTS } from '@/types/atom';
import type { SuggestedElement } from '@/types/atom';

interface SuggestedElementsProps {
  selectedElement: SuggestedElement | null;
  onBuildElement: (element: SuggestedElement) => void;
}

export const SuggestedElements: React.FC<SuggestedElementsProps> = ({
  selectedElement,
  onBuildElement
}) => {
  return (
    <Card className="bg-card border-border text-foreground shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
          <Zap className="w-5 h-5 text-primary" />
          العناصر المقترحة
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {SUGGESTED_ELEMENTS.map((element) => {
          const isSelected = selectedElement?.symbol === element.symbol;
          return (
            <motion.div
              key={element.symbol}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <Button
                onClick={() => onBuildElement(element)}
                variant={isSelected ? 'default' : 'outline'}
                className={`w-full justify-start text-right p-3 h-auto ${
                  isSelected
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-muted/40 hover:bg-muted border-border text-foreground'
                }`}
              >
                <div className="flex items-center gap-3 w-full">
                  <span className="text-xl">{element.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-base font-mono">{element.symbol}</span>
                      <span className="text-sm font-semibold">{element.name}</span>
                    </div>
                    <div className={`text-xs mt-0.5 ${isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                      {element.protons} بروتون • {element.neutrons} نيوترون • {element.electrons} إلكترون
                    </div>
                  </div>
                </div>
              </Button>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
};
