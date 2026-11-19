import React, {useState} from 'react';
import {useDocsSidebar} from '@docusaurus/plugin-content-docs/client';
import BackToTopButton from '@theme/BackToTopButton';
import DocRootLayoutMain from '@theme/DocRoot/Layout/Main';
import DocumentationNavigation from '@site/src/components/DocumentationNavigation';
import styles from './styles.module.css';

export default function DocRootLayout({children}) {
  const sidebar = useDocsSidebar();
  const [navigationHeight, setNavigationHeight] = useState(64);
  return (
    <div className={styles.layout} style={{'--documentation-nav-height': `${sidebar ? navigationHeight : 0}px`}}>
      <BackToTopButton />
      {sidebar && <DocumentationNavigation items={sidebar.items} onHeightChange={setNavigationHeight} />}
      <DocRootLayoutMain hiddenSidebarContainer>{children}</DocRootLayoutMain>
    </div>
  );
}
