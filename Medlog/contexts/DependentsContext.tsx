import React, { createContext, useContext, useMemo, useState } from "react";

export type Dependent = {
  id: string;
  name: string;
  relation: string;
  avatar?: string;
  priority: number;     // 1..N
  selected?: boolean;   // وضع الحذف
};

type Ctx = {
  list: Dependent[];
  setList: React.Dispatch<React.SetStateAction<Dependent[]>>;
  toggleSelect: (id: string) => void;
  removeMany: (ids: string[]) => void;
  add: (d: Omit<Dependent, "id" | "priority">) => void;
};

const DependentsContext = createContext<Ctx | null>(null);

export const useDependents = () => {
  const v = useContext(DependentsContext);
  if (!v) throw new Error("useDependents must be used within DependentsProvider");
  return v;
};

// بيانات افتراضية (تقدر تمسحها لاحقًا)
const SEED: Dependent[] = [
  { id: "1", name: "حسنة", relation: "جَدّة", priority: 1,
    avatar: "https://i.pravatar.cc/100?img=5" },
  { id: "2", name: "أحمد", relation: "ابن", priority: 2,
    avatar: "https://i.pravatar.cc/100?img=12" },
  { id: "3", name: "سارة", relation: "ابنة", priority: 3,
    avatar: "https://i.pravatar.cc/100?img=47" },
];

export function DependentsProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Dependent[]>(SEED);

  const toggleSelect = (id: string) =>
    setList(prev => prev.map(x => (x.id === id ? { ...x, selected: !x.selected } : x)));

  const removeMany = (ids: string[]) =>
    setList(prev => prev
      .filter(x => !ids.includes(x.id))
      .map((x, i) => ({ ...x, priority: i + 1, selected: false })));

  const add: Ctx["add"] = (d) =>
    setList(prev => [
      ...prev,
      { id: String(Date.now()), name: d.name, relation: d.relation, avatar: d.avatar, priority: prev.length + 1 },
    ]);

  const value = useMemo<Ctx>(() => ({ list, setList, toggleSelect, removeMany, add }), [list]);
  return <DependentsContext.Provider value={value}>{children}</DependentsContext.Provider>;
}
