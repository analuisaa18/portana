import React, { useEffect, useRef, useState } from 'react';
import { LockKeyhole, Menu, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { SkipLink } from '../common/SkipLink';
import { useSiteContent } from '../public/siteContent';
import { P5Layers } from '../../p5/P5Layers';
import { InteractiveStars } from '../common/InteractiveStars';

interface HeaderProps {
  currentView: string;
  onNavigate: (view: string, param?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ currentView, onNavigate }) => {
  const { settings } = useTheme();
  const { navigation } = useSiteContent();
  const brand = settings.portfolio_name || 'Portfólio';
  const links = navigation.links.filter((item) => item.visible);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const navigateFromMobileMenu = (view: string) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  return (
    <>
      <SkipLink />
      <header className="ref-header" ref={headerRef}>
        <div className="ref-header__inner">
          <P5Layers place="navbar" />
          <InteractiveStars place="navbar" />
          <button className="ref-header__brand" type="button" onClick={() => onNavigate('home')}>
            <span className="ref-header__asterisk" aria-hidden="true">✦</span>
            <span>{brand}</span>
          </button>

          <nav className="ref-header__nav" aria-label="Navegação principal">
            {links.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={currentView === item.id ? 'page' : undefined}
              >
                {item.label}
              </button>
            ))}
            {/* Último ícone: acesso à área administrativa (sempre leva a #/admin). */}
            {navigation.showAdminIcon !== false && (
              <button
                type="button"
                className="ref-header__social"
                onClick={() => onNavigate('admin')}
                aria-label="Área administrativa"
                title="Área administrativa"
                aria-current={currentView === 'admin' ? 'page' : undefined}
              >
                <LockKeyhole size={15} strokeWidth={1.8} aria-hidden="true" />
              </button>
            )}
          </nav>

          <button
            className="ref-header__mobile-toggle"
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="ref-mobile-menu"
          >
            {mobileMenuOpen ? <X size={25} strokeWidth={2} aria-hidden="true" /> :
              <Menu size={26} strokeWidth={2.2} aria-hidden="true" />}
          </button>

          <span className="ref-header__decor ref-header__decor--1" aria-hidden="true">✦</span>
          <span className="ref-header__decor ref-header__decor--2" aria-hidden="true">✧</span>
          <span className="ref-header__decor ref-header__decor--3" aria-hidden="true">✦</span>
          <span className="ref-header__decor ref-header__decor--4" aria-hidden="true">✧</span>
        </div>

        <nav
          id="ref-mobile-menu"
          className={`ref-header__mobile-menu${mobileMenuOpen ? ' is-open' : ''}`}
          aria-label="Navegação mobile"
          aria-hidden={!mobileMenuOpen}
        >
          {links.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateFromMobileMenu(item.id)}
              aria-current={currentView === item.id ? 'page' : undefined}
              tabIndex={mobileMenuOpen ? 0 : -1}
            >
              {item.label}
            </button>
          ))}
          {navigation.showAdminIcon !== false && (
            <button
              type="button"
              className="ref-header__mobile-admin"
              onClick={() => navigateFromMobileMenu('admin')}
              aria-current={currentView === 'admin' ? 'page' : undefined}
              tabIndex={mobileMenuOpen ? 0 : -1}
            >
              <LockKeyhole size={17} strokeWidth={1.8} aria-hidden="true" />
              <span>ADMIN</span>
            </button>
          )}
        </nav>
      </header>
    </>
  );
};
