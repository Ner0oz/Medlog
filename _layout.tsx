/* الجذر: مزوّد البيانات + تهيئة expo-router + GestureHandlerRootView */
import React, { createContext, useContext, useMemo, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Stack } from "expo-router";

export type Dependent = {
  id: string;
  name: string;
  relation: string;
  avatar?: string;
  priority: number;   // 1..N (أصغر = أولوية أعلى)
  selected?: boolean; // لوضع الحذف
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
  if (!v) throw new Error("useDependents must be used inside <DependentsProvider/>");
  return v;
};

// بيانات افتراضية بسيطة
const SEED: Dependent[] = [
  {
    id: "1",
    name: "حسنة",
    relation: "جَدّة",
      avatar: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRQrDAHfOV1Qi6UgniqmYt7CDZ7Xvjz2JlFB-AA9u7-sBzvGqExIzfSkNo&s',
    priority: 1,
  },
  {
    id: "2",
    name: "احمد",
    relation: "ابن",
      avatar: 'data:image/jpeg;base64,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',
    priority: 2,
  },
   {
      id: '3',
      name: 'سارة',
      relation: 'ابنة',
      avatar: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQZONf2o8A1i1uFbyhRxK1BVOboAVeLwKO1pw&s',
       priority: 3,

    },
];

function DependentsProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Dependent[]>(SEED);

  const toggleSelect = (id: string) =>
    setList(prev => prev.map(x => (x.id === id ? { ...x, selected: !x.selected } : x)));

  const removeMany = (ids: string[]) =>
    setList(prev => {
      const keep = prev.filter(x => !ids.includes(x.id));
      // أعِد ترقيم الأولويات
      return keep.map((x, i) => ({ ...x, priority: i + 1, selected: false }));
    });

  const add: Ctx["add"] = (d) =>
    setList(prev => [
      ...prev,
      {
        id: String(Date.now()),
        name: d.name,
        relation: d.relation,
        avatar: d.avatar,
        priority: prev.length + 1,
      },
    ]);

  const value = useMemo<Ctx>(
    () => ({ list, setList, toggleSelect, removeMany, add }),
    [list]
  );

  return <DependentsContext.Provider value={value}>{children}</DependentsContext.Provider>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <DependentsProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </DependentsProvider>
    </GestureHandlerRootView>
  );
}
