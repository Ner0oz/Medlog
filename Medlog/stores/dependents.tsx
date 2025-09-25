import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

export type Dependent = {
  id: string;
  email: string;
  name?: string;
  relation?: string;
};

type Ctx = {
  dependents: Dependent[];
  max: number;
  canAddMore: boolean;
  addDependent: (d: Omit<Dependent, "id">) => void;
  removeMany: (ids: string[]) => void;
  moveUp: (id: string) => void;
  moveDown: (id: string) => void;
};

const MAX_DEPENDENTS = 5;
const DependentsContext = createContext<Ctx | null>(null);

export function DependentsProvider({ children }: { children: React.ReactNode }) {
  const [dependents, setDependents] = useState<Dependent[]>([]);

  const canAddMore = dependents.length < MAX_DEPENDENTS;

  const addDependent = useCallback((dep: Omit<Dependent, "id">) => {
    setDependents(prev => {
      if (prev.length >= MAX_DEPENDENTS) return prev;
      return [{ ...dep, id: Date.now().toString() }, ...prev]; // الجديد بالأعلى
    });
  }, []);

  const removeMany = useCallback((ids: string[]) => {
    setDependents(prev => prev.filter(d => !ids.includes(d.id)));
  }, []);

  const moveUp = useCallback((id: string) => {
    setDependents(prev => {
      const idx = prev.findIndex(d => d.id === id);
      if (idx <= 0) return prev;
      const c = [...prev];
      [c[idx - 1], c[idx]] = [c[idx], c[idx - 1]];
      return c;
    });
  }, []);

  const moveDown = useCallback((id: string) => {
    setDependents(prev => {
      const idx = prev.findIndex(d => d.id === id);
      if (idx === -1 || idx === prev.length - 1) return prev;
      const c = [...prev];
      [c[idx + 1], c[idx]] = [c[idx], c[idx + 1]];
      return c;
    });
  }, []);

  const value = useMemo<Ctx>(() => ({
    dependents, max: MAX_DEPENDENTS, canAddMore,
    addDependent, removeMany, moveUp, moveDown
  }), [dependents, canAddMore, addDependent, removeMany, moveUp, moveDown]);

  return <DependentsContext.Provider value={value}>{children}</DependentsContext.Provider>;
}

export function useDependents() {
  const ctx = useContext(DependentsContext);
  if (!ctx) throw new Error("useDependents must be used within DependentsProvider");
  return ctx;
}
