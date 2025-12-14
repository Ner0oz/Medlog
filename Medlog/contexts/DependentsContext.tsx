// contexts/DependentsContext.tsx
import React, { createContext, useContext, useState, ReactNode } from "react";

type DependentItem = {
  id: string;
  name: string;
  relation: string; // Arabic label for UI, we map from canonical in service
  avatar?: string;
  priority?: number;
  selected?: boolean;
};

type Ctx = {
  list: DependentItem[];
  setList: React.Dispatch<React.SetStateAction<DependentItem[]>>;
  toggleSelect: (id: string) => void;
  removeMany: (ids: string[]) => void;
};

const DependentsContext = createContext<Ctx | undefined>(undefined);

export function DependentsProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<DependentItem[]>([]); // ✅ start empty

  const toggleSelect = (id: string) =>
    setList(prev => prev.map(x => x.id === id ? { ...x, selected: !x.selected } : x));

  const removeMany = (ids: string[]) =>
    setList(prev => prev.filter(x => !ids.includes(x.id)));

  return (
    <DependentsContext.Provider value={{ list, setList, toggleSelect, removeMany }}>
      {children}
    </DependentsContext.Provider>
  );
}

export const useDependents = () => {
  const ctx = useContext(DependentsContext);
  if (!ctx) throw new Error("useDependents must be used within DependentsProvider");
  return ctx;
};
