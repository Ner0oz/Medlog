import React, { createContext, useContext, useMemo, useState } from 'react';

export type Dependent = { id: string; name: string; relation: string; avatar?: string; email?: string };

type Ctx = {
  dependents: Dependent[];
  addDependent: (d: { id: string; email: string }) => void;
  removeById: (id: string) => void;
};

const DependentsContext = createContext<Ctx | null>(null);

export const DependentsProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [dependents, setDependents] = useState<Dependent[]>([
    {
      id: 'حسنة (جدّة)',
      name: 'حسنة',
      relation: 'جدّة',
      avatar: 'https://images.unsplash.com/photo-1544723795-3fb6469f5b39?w=256&q=80',
      email: 'hasnah@example.com',
    },
    {
      id: 'احمد (ابن)',
      name: 'احمد',
      relation: 'ابن',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=256&q=80',
      email: 'ahmed@example.com',
    },
    {
      id: 'سارة (ابنة)',
      name: 'سارة',
      relation: 'ابنة',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=256&q=80',
      email: 'sara@example.com',
    },
  ]);

  const addDependent = ({ id, email }: { id: string; email: string }) => {
    if (!id?.trim() || !email?.trim()) return;
    setDependents((prev) => {
      if (prev.some((d) => d.id === id.trim())) return prev;
      return [...prev, { id: id.trim(), name: id.trim(), relation: '', email: email.trim().toLowerCase() }];
    });
  };

  const removeById = (id: string) => setDependents((p) => p.filter((d) => d.id !== id));

  const value = useMemo(() => ({ dependents, addDependent, removeById }), [dependents]);
  return <DependentsContext.Provider value={value}>{children}</DependentsContext.Provider>;
};

export const useDependents = () => {
  const ctx = useContext(DependentsContext);
  if (!ctx) throw new Error('useDependents must be used within DependentsProvider');
  return ctx;
};
