import Link from 'next/link';
import { ContactDirectory } from '@/components/features/ContactDirectory';
import { allEmbassies } from '@/lib/catalog';
import { findEmergencyCountry } from '@/lib/seo';
import type { Embassy } from '@/types';

export default function EmbassyPage() {
    const offices: Record<string, Embassy[]> = {};
    for (const office of allEmbassies) {
        const place = findEmergencyCountry(office.country);
        if (!place) throw new Error('Missing contact region for ' + office.country);
        (offices[place.name] ??= []).push(office);
    }
    return (
        <div className="container mx-auto max-w-4xl px-4 py-8">
            <div className="bg-white rounded-xl border border-slate-100 p-4 sm:p-10">
                <h1 className="text-2xl sm:text-3xl font-bold mb-4">海外の日本大使館・領事館の連絡先</h1>
                <p className="mb-5 leading-7">主な公館と日本台湾交流協会の連絡先です。地域の管轄や時間外の案内は各公式サイトで確認してください。緊急時は先に<Link href="/emergency" className="underline text-red-700">現地の救急・警察</Link>に連絡してください。</p>
                <ContactDirectory kind="embassy" offices={offices} />
            </div>
        </div>
    );
}
