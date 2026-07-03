import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/config.ts');

const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ??
  'https://backend-production-05f40.up.railway.app';

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: apiUrl,
  },

  images: {
    remotePatterns: [
      // 모든 CloudFront 배포
      {
        protocol: 'https',
        hostname: '*.cloudfront.net',
        port: '',
      },
      // AWS S3 관련
      {
        protocol: 'https',
        hostname: '*.s3.amazonaws.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.s3.*.amazonaws.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default withNextIntl(nextConfig);
