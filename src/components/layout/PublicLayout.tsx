import type { ReactNode } from 'react';
import PublicNav from './PublicNav';
import Footer from '../Footer';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-shell">
      <PublicNav />
      <main className="public-main">{children}</main>
      <Footer />
    </div>
  );
}