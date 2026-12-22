'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ChevronRight, ClipboardList, HeartPulse, Landmark, LocateFixed, Mail, Menu, PhoneCall, Shield, X } from 'lucide-react';
import { GlobalSearch } from '@/components/features/GlobalSearch';
import { siteLinks } from '@/lib/site-links';

type LinkKey = keyof typeof siteLinks;

const desktopLinks: LinkKey[] = ['nearby', 'symptom', 'emergency', 'embassy', 'phrases', 'contact'];
const mobileGroups: { title: string; links: LinkKey[] }[] = [
    { title: '病院を探す', links: ['nearby', 'symptom'] },
    { title: '緊急時の連絡先', links: ['emergency', 'embassy'] },
    { title: '受診・渡航の準備', links: ['phrases', 'insurance', 'guide'] },
];

const icons = { nearby: LocateFixed, symptom: HeartPulse, emergency: PhoneCall, embassy: Landmark, phrases: BookOpen, contact: Mail, insurance: Shield, guide: ClipboardList };
const focusStyle = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700';

export function Header() {
    const pathname = usePathname();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const disclosure = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!isMenuOpen) return;
        const close = () => setIsMenuOpen(false);
        const closeFromOutside = (event: PointerEvent) => {
            if (event.target instanceof Node && !disclosure.current?.contains(event.target)) close();
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                close();
                trigger.current?.focus();
            }
        };
        const desktop = window.matchMedia('(min-width: 80rem)');
        document.addEventListener('pointerdown', closeFromOutside);
        document.addEventListener('keydown', closeOnEscape);
        desktop.addEventListener('change', close);
        window.addEventListener('popstate', close);
        window.addEventListener('open-global-search', close);
        return () => {
            document.removeEventListener('pointerdown', closeFromOutside);
            document.removeEventListener('keydown', closeOnEscape);
            desktop.removeEventListener('change', close);
            window.removeEventListener('popstate', close);
            window.removeEventListener('open-global-search', close);
        };
    }, [isMenuOpen]);

    function menuLink(key: LinkKey, mobile = false) {
        const [href, label] = siteLinks[key];
        const Icon = icons[key];
        const current = pathname === href ? 'page' : pathname?.startsWith(href + '/') ? 'location' : undefined;
        const color = key === 'emergency' ? 'text-red-700' : 'text-slate-700';
        return (
            <Link
                key={key}
                href={href}
                aria-current={current}
                onClick={mobile ? () => setIsMenuOpen(false) : undefined}
                className={`flex items-center rounded-md transition-colors hover:bg-slate-50 ${focusStyle} ${color} ${current ? 'bg-slate-100 font-semibold' : ''} ${mobile ? 'min-h-11 w-full gap-3 px-2.5' : 'min-h-11 gap-1.5 px-2 whitespace-nowrap'}`}
            >
                <Icon aria-hidden="true" className={`shrink-0 ${mobile ? 'size-[18px]' : 'size-4'}`} />
                {label}
                {mobile && <ChevronRight aria-hidden="true" className="ml-auto size-4 shrink-0 text-slate-400" />}
            </Link>
        );
    }

    return (
        <header className="w-full flex flex-col">
            <div className="fixed inset-x-0 top-0 z-50 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80 border-b border-sky-100/80 pt-[env(safe-area-inset-top)]">
                <div className="container mx-auto max-w-7xl flex h-14 sm:h-16 items-center gap-2 px-3 sm:px-4">
                    <Link href="/" className={`mr-auto flex min-w-0 items-center rounded ${focusStyle}`}>
                        <span className="font-bold text-[15px] sm:text-xl tracking-tight text-foreground truncate">
                            にほんごドクター<span className="text-primary">.com</span>
                        </span>
                    </Link>

                    <nav aria-label="メインメニュー" className="hidden xl:flex items-center gap-1 text-sm font-medium">
                        {desktopLinks.map((key) => menuLink(key))}
                    </nav>

                    <GlobalSearch variant="icon" />
                    <div
                        ref={disclosure}
                        className="xl:hidden"
                        onBlur={(event) => {
                            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsMenuOpen(false);
                        }}
                    >
                        <button
                            ref={trigger}
                            type="button"
                            className={`flex min-h-11 items-center gap-1 px-2 rounded-md text-sm font-medium hover:bg-muted ${focusStyle}`}
                            onClick={() => setIsMenuOpen((open) => !open)}
                            aria-label={isMenuOpen ? 'メニューを閉じる' : 'メニューを開く'}
                            aria-expanded={isMenuOpen}
                            aria-controls="mobile-nav"
                        >
                            {isMenuOpen ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
                            メニュー
                        </button>
                        <nav
                            id="mobile-nav"
                            aria-label="メインメニュー"
                            hidden={!isMenuOpen}
                            className="absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] sm:max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain border-y border-slate-200 bg-white shadow-md"
                        >
                            <div className="mx-auto max-w-2xl px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm font-medium">
                                {mobileGroups.map((group) => (
                                    <div key={group.title} className="border-b border-slate-100 py-2">
                                        <p className="px-2.5 text-xs font-semibold text-slate-500">{group.title}</p>
                                        <div className="sm:grid sm:grid-cols-2 sm:gap-x-3">
                                            {group.links.map((key) => menuLink(key, true))}
                                        </div>
                                    </div>
                                ))}
                                <div className="pt-1">{menuLink('contact', true)}</div>
                            </div>
                        </nav>
                    </div>
                </div>
            </div>

            <div className="h-[calc(3.5rem+env(safe-area-inset-top))] sm:h-[calc(4rem+env(safe-area-inset-top))] shrink-0" />

            <div className="border-b border-sky-100/70 bg-white">
                <div className="container mx-auto max-w-7xl px-1 sm:px-4 grid grid-cols-3 text-center sm:flex sm:gap-6 text-[13px] sm:text-sm font-medium text-slate-600 [&>a]:flex [&>a]:min-h-10 [&>a]:items-center [&>a]:justify-center">
                    <Link href="/asia" className="hover:text-primary transition-colors">アジア</Link>
                    <Link href="/north-america" className="hover:text-primary transition-colors">北米</Link>
                    <Link href="/latin-america" className="hover:text-primary transition-colors">中南米</Link>
                    <Link href="/europe" className="hover:text-primary transition-colors">ヨーロッパ</Link>
                    <Link href="/oceania" className="hover:text-primary transition-colors">オセアニア</Link>
                    <Link href="/africa-middle-east" className="hover:text-primary transition-colors">アフリカ・中東</Link>
                </div>
            </div>

            <GlobalSearch variant="modal" />
        </header>
    );
}
