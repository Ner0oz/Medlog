import { create } from "zustand";

export type Dependent = {
  id: string;
  name: string;
  relation?: string;
  email?: string;
  avatar?: string;
};

type State = {
  dependents: Dependent[];
  max: number;
  add: (d: Dependent) => void;
  addMany: (arr: Dependent[]) => void;
  removeMany: (ids: string[]) => void;
  clear: () => void;
};

export const useDependents = create<State>((set) => ({
  dependents: [
    { id: "1", name: "حسنة", relation: "جَدّة",
      avatar:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&q=80" },
    { id: "2", name: "أحمد", relation: "ابن",
      avatar:"https://images.unsplash.com/photo-1607603750909-408e193868c7?w=120&q=80" },
    { id: "3", name: "سارة", relation: "ابنة",
      avatar:"https://images.unsplash.com/photo-1544005316-04ce1f3c95a5?w=120&q=80" },
  ],
  max: 10,
  add: (d) => set((s) => ({ dependents: [d, ...s.dependents] })),
  addMany: (arr) => set((s) => ({ dependents: [...arr, ...s.dependents] })),
  removeMany: (ids) =>
    set((s) => ({ dependents: s.dependents.filter((d) => !ids.includes(d.id)) })),
  clear: () => set({ dependents: [] }),
}));

export const useCanAddMore = () =>
  useDependents((s) => s.dependents.length < s.max);
