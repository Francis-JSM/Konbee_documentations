import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import {
  DocxDownload,
  NativeDocContent,
  SourceDocumentNotes,
} from '@/components/NativeDocument';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    NativeDocContent,
    SourceDocumentNotes,
    DocxDownload,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
