import type { Embassy } from '@/types';

export function EmbassyContact({ office }: { office: Embassy }) {
    return (
        <div className="border-t border-slate-100 py-3 text-sm leading-6 break-words">
            <p className="font-semibold text-slate-900">{office.name}</p>
            <p lang="en" className="text-slate-600">{office.address}</p>
            {[[office.consularPhone ? '代表' : '電話', office.phone], ['領事部', office.consularPhone]].map(([label, phone]) =>
                phone && <a key={label} className="flex flex-wrap items-center gap-x-2 min-h-11 text-blue-800 underline" href={'tel:' + phone.replace(/[^+0-9]/g, '')}>
                    {label} <bdi className="font-semibold">{phone}</bdi>
                </a>)}
            <div className="flex flex-wrap gap-x-5 text-blue-700 underline underline-offset-4">
                <a href={office.website} target="_blank" rel="noopener noreferrer">公式サイト</a>
                {office.sourceUrl && office.sourceUrl !== office.website && <a href={office.sourceUrl} target="_blank" rel="noopener noreferrer">
                    {office.country === '台湾' ? '所在地・連絡先' : '外務省の公館一覧'}
                </a>}
            </div>
        </div>
    );
}
