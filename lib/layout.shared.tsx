import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import Image from 'next/image';
import { appName, gitConfig } from './shared';

function NavTitle() {
  return (
    <>
      <Image
        src="/img/logo.png"
        alt={appName}
        width={120}
        height={32}
        className="h-7 w-auto dark:hidden"
        priority
      />
      <Image
        src="/img/logo-white.png"
        alt={appName}
        width={120}
        height={32}
        className="hidden h-7 w-auto dark:block"
        priority
      />
      <span className="sr-only">{appName}</span>
    </>
  );
}

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <NavTitle />,
    },
    links: [
      {
        text: 'Overview',
        url: '/',
        active: 'nested-url',
      },
    ],
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}
