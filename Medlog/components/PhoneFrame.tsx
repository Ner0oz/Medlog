import type { ReactNode } from 'react';

/** Phones need no frame. PhoneFrame.web.tsx has the one for computers. */
export default function PhoneFrame({ children }: { children: ReactNode }) {
  return children;
}
