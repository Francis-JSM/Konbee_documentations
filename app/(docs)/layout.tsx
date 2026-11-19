import { source } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <DocsLayout
      tree={source.getPageTree()}
      {...baseOptions()}
      sidebar={{
        footer: (
          <p className="text-fd-muted-foreground px-2 text-xs">
            Copyright © {new Date().getFullYear()} Konbee. Built with Fumadocs.
          </p>
        ),
      }}
    >
      {children}
    </DocsLayout>
  );
}
