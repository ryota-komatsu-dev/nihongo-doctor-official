import Link from 'next/link';
import guides from '@/data/medical-guides.json';
import { findEmergencyCountry } from '@/lib/seo';
import { getCityDisplayName } from '@/lib/slugs';
import { emergencySources, emergencyNotes } from '@/app/emergency/data';

const countryGuides: Record<string, string> = guides.country;
const cityGuides: Record<string, string> = guides.city;
const mofaIndex = 'https://www.mofa.go.jp/mofaj/toko/medi/index.html';

export function OfficialSources({ country, city, urgent = false }: { country: string; city?: string; urgent?: boolean }) {
    const cityGuide = city && (cityGuides[city] || cityGuides[getCityDisplayName(city)]);
    const guide = cityGuide || countryGuides[country];
    const local = findEmergencyCountry(country);
    if (!local) return null;
    const anchor = local.nameEn.toLowerCase().replaceAll(' ', '-');
    return (
        <aside aria-label="緊急連絡先と公的な医療情報" className="mb-6 rounded-xl border border-slate-200 p-4 text-sm">
            <p className="font-semibold text-red-800">{urgent ? '命に関わるときはすぐに現地の救急へ' : local.name + 'の緊急番号（現地から）'}</p>
            <div className="flex flex-wrap gap-x-5">
                {local.numbers.map(item => <a key={item.number} href={'tel:' + item.number}
                    className="inline-flex min-h-11 flex-wrap items-center gap-x-1 text-red-800">
                    {item.label} <strong className="text-base underline">{item.number}</strong>
                </a>)}
            </div>
            {emergencyNotes[local.name] && <p className="mb-2 text-slate-700">{emergencyNotes[local.name]}</p>}
            <div className="flex flex-wrap gap-x-5 leading-8 underline underline-offset-4 text-blue-800">
                <a href={emergencySources[local.name]} target="_blank" rel="noopener noreferrer">緊急番号の出典</a>
                <a href={guide || mofaIndex} target="_blank" rel="noopener noreferrer">
                    外務省「世界の医療事情」{cityGuide && city ? getCityDisplayName(city) : guide ? local.name : '一覧'}
                </a>
                <a href="https://www.anzen.mofa.go.jp/" target="_blank" rel="noopener noreferrer">外務省の最新安全情報</a>
                <Link href={'/emergency#' + anchor}>国別の詳細</Link>
                <Link href={'/embassy#' + anchor}>現地の日本側窓口</Link>
            </div>
        </aside>
    );
}
