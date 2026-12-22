import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  poweredByHeader: false,
  async redirects() {
    return [
      ...(process.env.VERCEL_ENV === 'preview' ? [] : [{
        source: '/:path*',
        has: [{ type: 'host' as const, value: '(.*\\.vercel\\.app)' }],
        destination: 'https://nihongo-doctor.com/:path*',
        permanent: true,
      }]),
      { source: '/asia/thailand/sriracha/kasemrad-sriracha-hospital-11', destination: '/asia/thailand/sriracha/samitivej-sriracha-hospital-11', permanent: true },
      { source: '/asia/laos/vientiane/mahosot-hospital-international-clinic-90', destination: '/asia/laos/vientiane', permanent: false },
      { source: '/asia/laos/vientiane/international-clinic-91', destination: '/asia/laos/vientiane/french-medical-center-91', permanent: true },
      { source: '/oceania/australia/brisbane/nihongo-iryo-centre-257', destination: '/oceania/australia/gold-coast/nihongo-iryo-centre-257', permanent: true },
      { source: '/oceania/australia/brisbane/surfers-health-medical-center-258', destination: '/oceania/australia/gold-coast/surfers-health-medical-center-258', permanent: true },
      { source: '/oceania/new-zealand/auckland/health-point-japanese-gp-search-265', destination: '/oceania/new-zealand/auckland#gp-search', permanent: true },
      { source: '/symptom/brisbane-dental', destination: '/oceania/australia/brisbane', permanent: false },
      { source: '/symptom/santa-cruz-de-la-sierra-stomach', destination: '/latin-america/bolivia/santa-cruz-de-la-sierra', permanent: false },
      { source: '/symptom/santa-cruz-de-la-sierra-injury', destination: '/latin-america/bolivia/santa-cruz-de-la-sierra', permanent: false },
      { source: '/europe/spain/barcelona-interpreter/:path*', destination: '/europe/spain/barcelona#interpretation', permanent: true },
      { source: '/africa', destination: '/africa-middle-east', permanent: true },
      { source: '/africa/:path*', destination: '/africa-middle-east/:path*', permanent: true },
      { source: '/middle-east', destination: '/africa-middle-east', permanent: true },
      { source: '/middle-east/:path*', destination: '/africa-middle-east/:path*', permanent: true },
      { source: '/south-america', destination: '/latin-america', permanent: true },
      { source: '/south-america/:path*', destination: '/latin-america/:path*', permanent: true },
      { source: '/europe/netherlands/unknown', destination: '/europe/netherlands/amstelveen', permanent: true },
      { source: '/europe/netherlands/unknown/:path*', destination: '/europe/netherlands/amstelveen/:path*', permanent: true },
      { source: '/north-america/canada/toronto/unknown-157', destination: '/north-america/canada/toronto/hsuen-medicine-157', permanent: true },
      { source: '/north-america/canada/toronto/unknown-160', destination: '/north-america/canada/toronto/yamashiro-clinic-160', permanent: true },
      { source: '/europe/france/paris/unknown-178', destination: '/europe/france/paris/dr-ota-hiroaki-178', permanent: true },
      { source: '/europe/france/paris/unknown-180', destination: '/europe/france/paris/dr-kondo-takeshi-180', permanent: true },
      { source: '/europe/france/paris/unknown-181', destination: '/europe/france/paris/dr-mimura-teiji-181', permanent: true },
      { source: '/europe/france/paris/unknown-184', destination: '/europe/france/paris/dr-muller-184', permanent: true },
      { source: '/europe/france/paris/unknown-186', destination: '/europe/france/paris/dr-inazuma-186', permanent: true },
      { source: '/europe/switzerland/geneva/unknown-204', destination: '/europe/switzerland/geneva/dr-suzuki-risako-204', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self), microphone=(), camera=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
