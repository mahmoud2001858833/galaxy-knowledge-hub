import { useState, useCallback } from 'react';
import type { Particle, AtomData, SuggestedElement } from '@/types/atom';
import { calculateAtomData, createNewParticle } from '@/utils/atomCalculations';
import { resetAllParticlePositions } from '@/utils/atomPositioning';

export const useAtomSimulation = () => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [selectedSuggestedElement, setSelectedSuggestedElement] = useState<SuggestedElement | null>(null);

  const atomData: AtomData = calculateAtomData(particles);

  const addParticle = useCallback(
    (type: 'proton' | 'neutron' | 'electron') => {
      if (type === 'electron') {
        const currentElectrons = particles.filter((p) => p.type === 'electron').length;
        if (currentElectrons >= 118) return;
      } else {
        const currentNucleons = particles.filter((p) => p.type === 'proton' || p.type === 'neutron').length;
        if (currentNucleons >= 80) return;
      }

      const newParticle = createNewParticle(type, particles);
      const reorganizedParticles = resetAllParticlePositions([...particles, newParticle]);
      setParticles(reorganizedParticles);
    },
    [particles]
  );

  const removeParticle = useCallback(
    (type: 'proton' | 'neutron' | 'electron') => {
      const particleIndex = particles.findIndex((p) => p.type === type);
      if (particleIndex === -1) return;

      const remaining = particles.filter((_, index) => index !== particleIndex);
      setParticles(resetAllParticlePositions(remaining));
    },
    [particles]
  );

  const buildSuggestedElement = useCallback((element: SuggestedElement) => {
    const newParticles: Particle[] = [];

    for (let i = 0; i < element.protons + element.neutrons; i++) {
      const type = i < element.protons ? 'proton' : 'neutron';
      newParticles.push(createNewParticle(type, newParticles));
    }

    for (let i = 0; i < element.electrons; i++) {
      newParticles.push(createNewParticle('electron', newParticles));
    }

    setParticles(resetAllParticlePositions(newParticles));
    setSelectedSuggestedElement(element);
  }, []);

  const clearAll = useCallback(() => {
    setParticles([]);
    setSelectedSuggestedElement(null);
  }, []);

  const enforceCorrectPositions = useCallback(() => {
    setParticles((prevParticles) => resetAllParticlePositions(prevParticles));
  }, []);

  return {
    particles,
    atomData,
    selectedSuggestedElement,
    addParticle,
    removeParticle,
    buildSuggestedElement,
    clearAll,
    setParticles,
    enforceCorrectPositions,
  };
};
