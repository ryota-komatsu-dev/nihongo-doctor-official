import { emergencies } from '@/app/emergency/data';
import { getOutpatientSchedule } from '@/lib/open-status';
import { COUNTRY_JA_MAP } from '@/lib/constants';
import {
    displayClinicName,
    getCityDisplayName,
    getCityHref,
    getClinicHref,
    getCountryHref,
} from '@/lib/slugs';
import { Clinic } from '@/types';

export const SITE_URL = 'https://nihongo-doctor.com';

const PRIORITY_SPECIALTIES = ['皮膚科', '歯科', '小児科', '内科', '産婦人科', '眼科', '耳鼻科', '救急'] as const;

const COUNTRY_EMERGENCY_ALIASES: Record<string, string> = {
    '中国（香港）': '香港',
    'United States': 'アメリカ',
    USA: 'アメリカ',
    アメリカ: 'アメリカ',
    UK: '英国',
    'United Kingdom': '英国',
    イギリス: '英国',
    英国: '英国',
    UAE: 'UAE',
    アラブ首長国連邦: 'UAE',
};

export interface DirectoryLink {
    name: string;
    href: string;
    count: number;
}

export interface DirectoryFaq {
    question: string;
    answer: string;
}

export function countryLabel(country: string) {
    return COUNTRY_JA_MAP[country] || country;
}

export function collectSpecialties(clinics: Clinic[]) {
    const found = new Set<string>();
    for (const clinic of clinics) {
        for (const raw of clinic.specialties || []) {
            for (const key of PRIORITY_SPECIALTIES) {
                if (key === '内科' && !/^(一般|総合)?内科/.test(raw)) continue;
                if (raw.includes(key) || (key === '耳鼻科' && raw.includes('耳鼻')) || (key === '歯科' && raw.includes('歯内療法'))) {
                    found.add(key);
                }
            }
        }
    }
    return PRIORITY_SPECIALTIES.filter((item) => found.has(item));
}

export function findEmergencyCountry(country: string) {
    const ja = countryLabel(country);
    const target = COUNTRY_EMERGENCY_ALIASES[country] || COUNTRY_EMERGENCY_ALIASES[ja] || ja || country;
    for (const region of emergencies) {
        const match = region.countries.find(
            (item) => item.name === target || item.nameEn === country || item.name === country || item.nameEn === ja
        );
        if (match) return match;
    }
    return null;
}

export function emergencySummary(country: string) {
    const match = findEmergencyCountry(country);
    if (!match) return null;
    return match.numbers.map((item) => `${item.label} ${item.number}`).join(' / ');
}

export function cityGroups(clinics: Clinic[]): DirectoryLink[] {
    const map = new Map<string, DirectoryLink>();
    for (const clinic of clinics) {
        const href = getCityHref(clinic.continent, clinic.country, clinic.city);
        const current = map.get(href);
        if (current) {
            current.count += 1;
        } else {
            map.set(href, { name: getCityDisplayName(clinic.city), href, count: 1 });
        }
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
}

export function countryGroups(clinics: Clinic[]): DirectoryLink[] {
    const map = new Map<string, DirectoryLink>();
    for (const clinic of clinics) {
        const href = getCountryHref(clinic.continent, clinic.country);
        const current = map.get(href);
        if (current) {
            current.count += 1;
        } else {
            map.set(href, { name: countryLabel(clinic.country), href, count: 1 });
        }
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
}

function specialtyPhrase(labels: string[]) {
    if (labels.length === 0) return '';
    if (labels.length === 1) return labels[0];
    if (labels.length === 2) return `${labels[0]}・${labels[1]}`;
    return `${labels.slice(0, 3).join('・')}など`;
}

export function directoryCopy(place: string, clinics: Clinic[]) {
    const title = `${place}の日本語対応病院・クリニック`;
    const countries = countryGroups(clinics);
    const cities = cityGroups(clinics);
    const names = countries.length > 1 ? countries.map(item => item.name)
        : cities.length > 1 ? cities.map(item => item.name)
        : clinics.map(displayClinicName).filter(item => item.length <= 25);
    const example = names.slice(0, 2).join('、') + (names.length > 2 ? 'など' : '');
    const specialties = specialtyPhrase(collectSpecialties(clinics));
    const description = [
        `${place}で日本語の診察やサポートがある医療機関${clinics.length}件を掲載。`,
        example && (cities.length > 1 ? `${example}の施設を検索できます。` : `掲載施設は${example}です。`),
        specialties ? `${specialties}の診療科や連絡先、日本語対応の内容を確認できます。` : '所在地や日本語対応の内容を確認できます。',
    ].filter(Boolean).join('');
    return { title, description };
}

export function breadcrumbJsonLd(items: { name: string; href?: string }[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            ...(item.href ? { item: `${SITE_URL}${item.href}` } : {}),
        })),
    };
}

export function itemListJsonLd(name: string, description: string, path: string, clinics: Clinic[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name,
        description,
        url: `${SITE_URL}${path}`,
        numberOfItems: clinics.length,
        itemListElement: clinics.map((clinic, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: displayClinicName(clinic),
            url: `${SITE_URL}${getClinicHref(clinic)}`,
        })),
    };
}

export function faqJsonLd(faqs: DirectoryFaq[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
            },
        })),
    };
}

export function medicalClinicJsonLd(clinic: Clinic, name: string, path: string) {
    const isHospital = /病院|\bhospital\b/i.test(name + ' ' + clinic.nameEn);
    const schedule = getOutpatientSchedule(clinic);
    const openingHours = schedule && Object.entries(schedule).flatMap(([day, times]) => {
        const entries: string[] = [];
        const weekday = day[0].toUpperCase() + day[1];
        for (let index = 0; index + 1 < times.length; index += 2) {
            entries.push(`${weekday} ${times[index]}-${times[index + 1]}`);
        }
        return entries;
    });
    return {
        '@context': 'https://schema.org',
        '@type': isHospital ? 'Hospital' : 'MedicalClinic',
        name,
        alternateName: clinic.nameEn && clinic.nameEn !== name ? clinic.nameEn : undefined,
        url: `${SITE_URL}${path}`,
        telephone: clinic.phone && !clinic.contactNeedsReview ? clinic.phoneClean || clinic.phone : undefined,
        address: clinic.onlineOnly ? undefined : {
            '@type': 'PostalAddress',
            streetAddress: clinic.address,
            addressLocality: clinic.addressCity || getCityDisplayName(clinic.city),
            addressCountry: countryLabel(clinic.addressCountry || clinic.country),
        },
        geo:
            clinic.lat && clinic.lng
                ? { '@type': 'GeoCoordinates', latitude: clinic.lat, longitude: clinic.lng }
                : undefined,
        openingHours: openingHours?.length ? openingHours : undefined,
        sameAs: !clinic.contactNeedsReview && !/\.pdf|blue-assistance|doctolib/i.test(clinic.website) ? clinic.website || undefined : undefined,
    };
}

export function clinicPageCopy(clinic: Clinic, name: string) {
    const city = getCityDisplayName(clinic.city);
    const countryJa = countryLabel(clinic.country);
    const specialties = specialtyPhrase(collectSpecialties([clinic]));
    const location = clinic.addressCountry ? `${city}近郊` : clinic.addressCity || city;
    const info = clinic.phone && clinic.address && !/未確認|要確認|サイトで確認/.test(clinic.address) ? '電話・アクセス' : '受診案内';
    const title = `${name}（${location}）｜${info}`;
    const description = [
        `${clinic.addressCountry || countryJa}・${clinic.addressCity || city}の${name}。`,
        clinic.phone && clinic.sourceUrl && clinic.lastReviewedAt ? `電話 ${clinic.phone}。` : '',
        clinic.japaneseSupportDetails ? `${clinic.japaneseSupportDetails.replace(/。$/, '')}。` : '日本語対応の医療機関です。',
        specialties ? `掲載診療科は${specialties}です。` : '',
        clinic.website ? '所在地と受診先のサイトも確認できます。' : '受診前に受付状況をご確認ください。',
    ]
        .filter(Boolean)
        .join('').replace(/\s+/g, ' ');
    return { title, description, city, countryJa };
}

