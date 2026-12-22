import { OfficialSources } from './OfficialSources';
import { type ReactNode } from 'react';
import Link from 'next/link';
import { Clinic } from '@/types';
import { ClinicList } from '@/components/features/ClinicList';
import type { DirectoryLink } from '@/lib/seo';
import { CONTINENT_JA } from '@/lib/slugs';

type Crumb = { href?: string; label: string };

export function ClinicDirectory({
    title,
    clinics,
    description,
    crumbs,
    links,
    linksLabel,
    local,
    children,
}: {
    title: string;
    clinics: Clinic[];
    description: string;
    crumbs: Crumb[];
    links?: DirectoryLink[];
    linksLabel?: string;
    local?: { country: string; city?: string };
    children?: ReactNode;
}) {
    return (
        <div className="container mx-auto max-w-7xl py-10 px-4 min-h-[100dvh]">
            <div className="text-sm text-muted-foreground mb-6 flex flex-wrap items-center gap-2">
                {crumbs.map((crumb, index) => (
                    <span key={`${crumb.label}-${index}`} className="flex items-center gap-2">
                        {index > 0 && <span>/</span>}
                        {crumb.href ? (
                            <Link href={crumb.href} className="hover:text-primary transition-colors">
                                {crumb.label}
                            </Link>
                        ) : (
                            <span className="text-foreground">{crumb.label}</span>
                        )}
                    </span>
                ))}
            </div>

            <h1 className="mb-3 text-2xl sm:text-3xl font-bold leading-snug break-words">{title}</h1>
            <p className="mb-5 text-sm text-slate-600 leading-7">{description}</p>
            {links && links.length > 0 && (
                <nav aria-label={linksLabel} className="mb-6 flex flex-wrap gap-2">
                    {links.map((link) => (
                        <Link key={link.href} href={link.href} className="rounded-full border px-3 py-1.5 text-sm hover:border-primary hover:text-primary">
                            {link.name}
                        </Link>
                    ))}
                </nav>
            )}
            {local && <OfficialSources {...local} />}
            <ClinicList clinics={clinics} />
            {children}
        </div>
    );
}

export function continentLabel(name: string) {
    return CONTINENT_JA[name] || name;
}
