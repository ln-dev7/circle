import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
   /* config options here */
   devIndicators: false,
};

export default process.env.NODE_ENV === 'development'
   ? async (phase: string, context: { defaultConfig: unknown }) =>
        (await import('vibegarden/next/config')).withVibegarden(nextConfig)(phase, context)
   : nextConfig;
