import type { Metadata } from 'next';

const siteName = 'にほんごドクター.com';
const image = { url: '/og-image.png', width: 640, height: 640, alt: siteName };

export function pageMetadata(path: string, title: string, description: string, type: 'website' | 'article' = 'website'): Metadata {
    const sharedTitle = title + ' | ' + siteName;
    return {
        title,
        description,
        alternates: { canonical: path },
        openGraph: {
            title: sharedTitle, description, url: path, siteName,
            type, locale: 'ja_JP', images: [image],
        },
        twitter: { card: 'summary', title: sharedTitle, description, images: [image.url] },
    };
}
