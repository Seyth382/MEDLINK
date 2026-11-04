import type { ReactNode } from 'react';
import logo from '@/shared/assets/5328d.svg';
import './access.css';

export function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <div className="access medlink-visual">
      <header className="access-header">
        <img src={logo} alt="MEDLINK" width="127" height="61" />
        <p>Historial médico personal</p>
      </header>
      <main className="access-layout">
        <section className="access-intro" aria-labelledby="access-intro-title">
          <div>
            <p className="access-eyebrow">TU ESPACIO PERSONAL</p>
            <h1 id="access-intro-title">Tu historia de salud, contigo</h1>
            <p className="access-description">
              Un espacio para reunir tu información de salud y tenerla a mano
              cuando la necesites.
            </p>
          </div>
          <div className="access-motif" aria-hidden="true">
            <span>+</span>
          </div>
        </section>
        <section className="access-card" aria-label="Acceso a MEDLINK">
          {children}
        </section>
      </main>
    </div>
  );
}
