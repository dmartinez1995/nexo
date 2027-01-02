import type { ReactNode } from 'react';

export interface ProductSvgSpec {
  bg: string;
  render: () => ReactNode;
}
