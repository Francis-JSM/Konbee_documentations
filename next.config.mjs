import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

const isDev = process.env.NODE_ENV === 'development';

/** @type {import('next').NextConfig} */
const config = {
  // Production writes the static `out/` site. In dev, export mode throws
  // "missing param in generateStaticParams()" for any URL that is not a page.
  ...(isDev ? {} : { output: 'export' }),
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default withMDX(config);
