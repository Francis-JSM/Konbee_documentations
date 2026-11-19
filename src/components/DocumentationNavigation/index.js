import React, {useEffect, useRef} from 'react';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import styles from './styles.module.css';

const normalizePath = (value = '') => value.split(/[?#]/)[0].replace(/\/$/, '');

function itemIsActive(item, pathname) {
  return (item.href && normalizePath(item.href) === normalizePath(pathname)) ||
    (item.items || []).some((child) => itemIsActive(child, pathname));
}

function NavigationItem({item, pathname, closeMenus, onToggle}) {
  const active = itemIsActive(item, pathname);
  if (item.type === 'category') {
    return (
      <li className={styles.item}>
        <details className={styles.category} onToggle={onToggle}>
          <summary className={`${styles.trigger} ${active ? styles.active : ''}`}>
            {item.label}<span className={styles.caret} aria-hidden="true">▾</span>
          </summary>
          <ul className={styles.dropdown}>
            {item.href && (
              <li>
                <Link
                  to={item.href}
                  onClick={closeMenus}
                  aria-current={normalizePath(item.href) === normalizePath(pathname) ? 'page' : undefined}>
                  {item.label} overview
                </Link>
              </li>
            )}
            {item.items.map((child, index) => (
              <NavigationItem key={child.href || `${child.label}-${index}`} item={child} pathname={pathname} closeMenus={closeMenus} onToggle={onToggle} />
            ))}
          </ul>
        </details>
      </li>
    );
  }
  if (item.type !== 'link') return null;
  return (
    <li className={styles.item}>
      <Link
        to={item.href}
        className={active ? styles.active : undefined}
        aria-current={active ? 'page' : undefined}
        onClick={closeMenus}>
        {item.label}
      </Link>
    </li>
  );
}

export default function DocumentationNavigation({items, onHeightChange}) {
  const navigationRef = useRef(null);
  const {pathname} = useLocation();
  const closeMenus = () => navigationRef.current?.querySelectorAll('details[open]').forEach((menu) => {menu.open = false;});

  useEffect(() => {
    const navigation = navigationRef.current;
    const observer = new ResizeObserver(() => onHeightChange(navigation.getBoundingClientRect().height));
    observer.observe(navigation);
    const closeOutside = (event) => {
      if (!navigation.contains(event.target)) closeMenus();
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', closeOutside);
    };
  }, [onHeightChange]);

  useEffect(() => {closeMenus();}, [pathname]);

  const onToggle = (event) => {
    if (!event.currentTarget.open) return;
    navigationRef.current.querySelectorAll('details[open]').forEach((menu) => {
      if (menu !== event.currentTarget && !menu.contains(event.currentTarget)) menu.open = false;
    });
  };

  return (
    <nav
      ref={navigationRef}
      className={styles.navigation}
      aria-label="Documentation navigation"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          const menu = event.target.closest('details');
          closeMenus();
          menu?.querySelector('summary')?.focus();
        }
      }}>
      <ul className={styles.bar}>
        {items.map((item, index) => (
          <NavigationItem key={item.href || `${item.label}-${index}`} item={item} pathname={pathname} closeMenus={closeMenus} onToggle={onToggle} />
        ))}
      </ul>
    </nav>
  );
}
