import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Preferencias de presentación de la demo (no son estado de negocio: «Reiniciar demo» no las toca).
 * `panelPlegado` es `null` hasta que la persona lo decide: entonces manda el tamaño de pantalla
 * (plegado por defecto en móvil, desplegado en escritorio).
 */
export interface PrefsInterfaz {
  barraPlegada: boolean;
  panelPlegado: boolean | null;
  setBarraPlegada: (v: boolean) => void;
  setPanelPlegado: (v: boolean) => void;
}

export const useInterfaz = create<PrefsInterfaz>()(
  persist(
    (set) => ({
      barraPlegada: false,
      panelPlegado: null,
      setBarraPlegada: (barraPlegada) => set({ barraPlegada }),
      setPanelPlegado: (panelPlegado) => set({ panelPlegado }),
    }),
    {
      name: 'jardinarium-interfaz',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ barraPlegada: s.barraPlegada, panelPlegado: s.panelPlegado }),
    },
  ),
);
