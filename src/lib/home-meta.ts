import { getPublishedStats } from '@/lib/catalog';

const { clinicCount, countryCount } = getPublishedStats();
export const homeTitle = '海外の日本語対応病院を探す｜にほんごドクター.com';
export const homeDescription = `海外で日本語が通じる病院・クリニックを都市名や診療科で検索。${countryCount}カ国・地域の${clinicCount}件を掲載。日本語での診察や通訳の有無、電話番号、地図、現地の緊急連絡先を確認できます。`;
const siteUrl = 'https://nihongo-doctor.com';
const siteDescription = homeDescription;

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "にほんごドクター.com",
  alternateName: ["にほんごドクター", "日本語ドクター", "nihongo-doctor.com"],
  url: siteUrl,
  description: siteDescription,
  inLanguage: "ja-JP",
};

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "にほんごドクター.com",
  alternateName: "にほんごドクター",
  url: siteUrl,
  logo: `${siteUrl}/icon-512.png`,
  description: siteDescription,
  inLanguage: "ja-JP",
  areaServed: "Worldwide",
  knowsAbout: ["海外の日本語対応病院", "日本人クリニック", "海外旅行時の受診"],
};
