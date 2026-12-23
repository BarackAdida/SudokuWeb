import type { ReactNode } from 'react';
import Navbar from '../Navbar';
import Footer from '../Footer';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">{children}</main>
      <Footer />
    </div>
  );
}
