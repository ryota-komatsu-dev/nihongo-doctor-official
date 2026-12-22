'use client';

import { useState } from 'react';
import { emergencies, emergencyNotes, emergencySources, supplementarySources } from '@/app/emergency/data';
import { EmbassyContact } from './EmbassyContact';
import type { Embassy } from '@/types';

const aliases: Record<string, string> = {
    英国: 'イギリス United Kingdom', アメリカ: '米国 アメリカ合衆国 United States',
    UAE: 'アラブ首長国連邦 ドバイ', チェコ: 'Czech Republic', 香港: '中国（香港）',
};

export function ContactDirectory({ kind, offices = {} }: {
    kind: 'emergency' | 'embassy';
    offices?: Record<string, Embassy[]>;
}) {
    const [query, setQuery] = useState('');
    const search = query.normalize('NFKC').toLowerCase().trim();
    const fold = (value: string) => value.normalize('NFKC').toLowerCase();
    const exact = emergencies.flatMap(group => group.countries).find(c =>
        [c.name, c.nameEn, ...(aliases[c.name]?.split(' ') || [])].some(value => fold(value) === search)
    );
    const sections = emergencies.map(group => ({
        ...group,
        countries: group.countries.filter(c => exact ? exact === c : [c.name, c.nameEn, aliases[c.name], group.label,
            ...(offices[c.name] || []).map(e => e.name)].some(value => value && fold(value).includes(search))),
    })).filter(group => group.countries.length);
    return (
        <div className="mb-10" id="contact-search">
            <label className="block text-sm font-semibold">
                国・地域名で絞り込む
                <input type="search" value={query} onChange={e => setQuery(e.target.value)}
                    placeholder="例　韓国、イギリス、Canada"
                    className="mt-2 block w-full rounded-xl border border-slate-300 p-3 text-base font-normal" />
            </label>
            <nav aria-label="地域を選ぶ" className="my-4 flex flex-wrap gap-2">
                {sections.map(group => <a key={group.region} href={'#' + group.region}
                    className="rounded-full bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800 hover:bg-blue-100">{group.label}</a>)}
            </nav>
            <p role="status" className="text-sm text-slate-600">{sections.length
                ? sections.reduce((total, group) => total + group.countries.length, 0) + 'カ国・地域'
                : '該当する国・地域がありません。国名や英語名でお試しください。'}</p>
            {sections.map(group => <section className="mt-8 scroll-mt-36" key={group.region} id={group.region}>
                <div className="mb-3 flex flex-wrap items-center justify-between">
                    <h2 className="font-bold text-xl">{group.label}</h2>
                    <a href="#contact-search" className="text-sm text-blue-800 underline">絞り込みに戻る</a>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {group.countries.map(c => <article key={c.name} id={c.nameEn.toLowerCase().replaceAll(' ', '-')}
                        className="min-w-0 rounded-xl border border-slate-200 p-4 scroll-mt-36">
                        <h3 className="font-bold text-lg mb-2"><span aria-hidden="true">{c.flag}</span> {c.name}
                            {c.name !== c.nameEn && <span lang="en" className="ml-2 text-sm font-normal text-slate-500">{c.nameEn}</span>}</h3>
                        {kind === 'embassy' ? offices[c.name]?.map(office =>
                            <EmbassyContact key={office.name} office={office} />) : <>
                            {c.numbers.map(n => <a key={n.number} href={'tel:' + n.number}
                                className="flex flex-wrap items-center justify-between gap-x-3 min-h-12 border-t border-slate-100 py-1 text-sm hover:bg-red-50">
                                <span>{n.label}</span><bdi className="font-bold text-xl text-red-700 underline">{n.number}</bdi>
                            </a>)}
                            {emergencyNotes[c.name] && <p className="my-2 text-sm leading-6">{emergencyNotes[c.name]}</p>}
                            <div className="mt-2 flex flex-wrap gap-x-4 text-sm text-blue-800 underline leading-7">
                                <a href={emergencySources[c.name]} target="_blank" rel="noopener noreferrer">
                                    {emergencySources[c.name].includes('gov.uk') ? '英国政府の緊急連絡先（英語）' : '外務省の緊急連絡先'}
                                </a>
                                {supplementarySources[c.name] && <a href={supplementarySources[c.name]}>{c.name === 'UAE' ? 'UAE' : '英国'}政府の案内（英語）</a>}
                            </div>
                        </>}
                    </article>)}
                </div>
            </section>)}
        </div>
    );
}
