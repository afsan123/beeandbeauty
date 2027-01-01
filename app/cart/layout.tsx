import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Your bag | Bee & Beauty',
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
