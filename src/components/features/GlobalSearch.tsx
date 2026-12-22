"use client";

import * as React from "react";
import { Search, MapPin, Building2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { makeClinicSearch } from "@/lib/clinic-search";
import { useLanguage } from "@/contexts/LanguageContext";
import { OpenStatusDot } from "@/components/features/OpenStatusDot";

interface GlobalSearchProps {
    variant?: 'default' | 'hero' | 'icon' | 'modal';
}

type Search = ReturnType<typeof makeClinicSearch>;
let pendingSearch: Promise<Search> | undefined;

function loadSearch() {
    if (!pendingSearch) {
        pendingSearch = Promise.all([import('@/lib/catalog'), import('@/lib/clinic-search')])
            .then(([{ publishedClinics }, { makeClinicSearch }]) => makeClinicSearch(publishedClinics))
            .catch(error => {
                pendingSearch = undefined;
                throw error;
            });
    }
    return pendingSearch;
}

function SearchDialog() {
    const dialog = React.useRef<HTMLDialogElement>(null);
    const input = React.useRef<HTMLInputElement>(null);
    const [search, setSearch] = React.useState<Search | null>(null);
    const [loadFailed, setLoadFailed] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const [selected, setSelected] = React.useState(-1);
    const [limit, setLimit] = React.useState(30);
    const { t } = useLanguage();
    const router = useRouter();
    const { hits, alternatives } = React.useMemo(() => search ? search(query) : { hits: [], alternatives: [] }, [query, search]);
    const results = (hits.length ? hits : alternatives).slice(0, limit);

    function updateQuery(value: string) {
        setSelected(-1);
        setLimit(30);
        setQuery(value);
        dialog.current?.querySelector('ul')?.scrollTo(0, 0);
    }
    React.useEffect(() => {
        const element = dialog.current;
        function open(event: Event) {
            updateQuery((event as CustomEvent<{ query?: string }>).detail?.query ?? '');
            setLoadFailed(false);
            loadSearch().then(fn => setSearch(() => fn)).catch(() => setLoadFailed(true));
            if (!element?.open) element?.showModal();
            input.current?.focus();
        }
        function down(event: KeyboardEvent) {
            if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return;
            event.preventDefault();
            if (element?.open) element.close();
            else open(event);
        }
        window.addEventListener('open-global-search', open);
        document.addEventListener('keydown', down);
        return () => {
            window.removeEventListener('open-global-search', open);
            document.removeEventListener('keydown', down);
        };
    }, []);

    const active = hits.length && selected < 0 ? 0 : selected;
    function navigate(i: number) {
        if (i < 0 || !results[i]) return;
        dialog.current?.close();
        router.push(results[i].href);
    }
    function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (!results.length || event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === 'Enter' && active >= 0) {
            event.preventDefault();
            navigate(active);
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault();
            const next = active < 0 ? (event.key === 'ArrowUp' ? results.length - 1 : 0)
                : (active + (event.key === 'ArrowUp' ? -1 : 1) + results.length) % results.length;
            setSelected(next);
            document.getElementById('clinic-result-' + next)?.scrollIntoView({ block: 'nearest' });
        }
    }
    const label = t('都市名・病院名・診療科で探す', 'Search by city, clinic, or specialty');
    return (
        <dialog ref={dialog} aria-label={label}
            className="fixed inset-x-0 top-[7dvh] mx-auto mb-auto mt-0 w-[94vw] max-w-xl overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-900/45"
            onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
            <div className="flex max-h-[82dvh] flex-col">
                <div className="flex items-center gap-2 px-3 border-b">
                    <Search aria-hidden="true" className="size-5 text-blue-600" />
                    <input ref={input} value={query} autoComplete="off" aria-label={label}
                        aria-controls="clinic-results" aria-expanded="true" aria-autocomplete="list" role="combobox"
                        aria-activedescendant={results.length && active >= 0 ? 'clinic-result-' + active : undefined}
                        placeholder={label} onChange={event => updateQuery(event.target.value)} onKeyDown={onKeyDown}
                        className="min-w-0 flex-1 py-4 text-base outline-none focus:border-b-2 focus:border-blue-600" />
                    <button type="button" className="p-3 rounded-full hover:bg-slate-100" aria-label={t('閉じる','Close')}
                        onClick={() => dialog.current?.close()}><X className="size-5" /></button>
                </div>
                <p role="status" className="px-4 py-3 text-sm text-slate-600">
                    {loadFailed ? '検索データを取得できません。通信を確認して開き直してください。'
                        : !search ? '検索データを読み込んでいます…'
                        : !query.trim() ? t('例　台北 日本語 病院、バンコク 内科', 'Try Taipei or Bangkok')
                        : hits.length ? t('候補 ' + hits.length + '件', hits.length + ' results')
                            : t('条件に一致する施設はありません。', 'No matching clinics. ')}
                    {alternatives.length > 0 && t('診療科を絞らずに探す場合はこちら。', 'Browse all clinics in this area.')}
                </p>
                <ul role="listbox" id="clinic-results" aria-label={t('検索候補','Search results')} className="overflow-y-auto overscroll-contain px-2 pb-2">
                    {results.map((result, index) => {
                        const Icon = result.clinic ? Building2 : MapPin;
                        return <li key={result.href} role="option" aria-selected={index === active}
                            id={'clinic-result-' + index} onClick={() => navigate(index)}
                            className="flex items-center gap-3 p-3 cursor-pointer rounded-xl hover:bg-slate-100 aria-selected:bg-blue-50">
                            <Icon className="size-5 shrink-0 text-blue-700" />
                            <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold break-words">{result.title}</div>
                                <div className="mt-1 text-xs text-slate-600">{result.subtitle}</div>
                            </div>
                            {result.clinic && <OpenStatusDot clinic={result.clinic} />}
                        </li>;
                    })}
                </ul>
                {Math.max(hits.length, alternatives.length) > limit && <button type="button"
                    className="border-t p-3 text-sm font-semibold text-blue-800" onClick={() => setLimit(limit + 30)}>
                    {t('さらに表示','Show more')}</button>}
                {(loadFailed || (!hits.length && !!query.trim())) && <Link onClick={() => dialog.current?.close()} className="p-3 border-t text-sm text-red-700 underline" href="/emergency">
                    {t('現地の緊急番号を見る','Emergency contacts')}</Link>}
            </div>
        </dialog>
    );
}

export function GlobalSearch({ variant = 'default' }: GlobalSearchProps) {
    const { t } = useLanguage();
    function triggerOpen(query?: string) {
        window.dispatchEvent(new CustomEvent('open-global-search', { detail: { query } }));
    }
    if (variant === 'modal') return <SearchDialog />;
    return (
        <>
            {variant === 'hero' ? (
                <div className="w-full max-w-3xl mx-auto flex flex-col items-center">
                    <button
                        onClick={() => triggerOpen()}
                        className="flex items-center w-full bg-white h-12 sm:h-16 rounded-full shadow-lg border border-border/50 hover:shadow-xl transition-all duration-300 pr-1.5 pl-4 sm:pr-2 sm:pl-6 group overflow-hidden"
                    >
                        <Search className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                        <span className="flex-1 text-left text-muted-foreground ml-2 sm:ml-3 text-sm sm:text-base truncate">
                            {t('都市名・病院名・診療科で探す', 'Search by city, clinic, or specialty')}
                        </span>
                        <span className="bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-8 py-2 md:py-2.5 rounded-full font-medium transition-colors ml-2 shrink-0 h-9 sm:h-12 flex items-center justify-center">
                            {t('検索', 'Search')}
                        </span>
                    </button>
                    <div className="flex flex-wrap justify-center gap-2 mt-4 text-xs sm:text-sm">
                        <button onClick={() => triggerOpen('内科')} className="px-3 py-1.5 bg-white/60 hover:bg-white backdrop-blur-sm border border-slate-200/50 rounded-full text-slate-600 transition-colors shadow-sm">
                            #内科
                        </button>
                        <button onClick={() => triggerOpen('小児科')} className="px-3 py-1.5 bg-white/60 hover:bg-white backdrop-blur-sm border border-slate-200/50 rounded-full text-slate-600 transition-colors shadow-sm">
                            #小児科
                        </button>
                        <button onClick={() => triggerOpen('歯科')} className="px-3 py-1.5 bg-white/60 hover:bg-white backdrop-blur-sm border border-slate-200/50 rounded-full text-slate-600 transition-colors shadow-sm">
                            #歯科
                        </button>
                        <button onClick={() => triggerOpen('24時間救急')} className="px-3 py-1.5 bg-white/60 hover:bg-white backdrop-blur-sm border border-slate-200/50 rounded-full text-slate-600 transition-colors shadow-sm">
                            #24時間救急
                        </button>
                    </div>
                </div>
            ) : variant === 'icon' ? (
                <button
                    onClick={() => triggerOpen()}
                    className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-full transition-colors"
                    aria-label={t('病院を検索', 'Search clinics')}
                >
                    <Search className="w-5 h-5" />
                </button>
            ) : (
                <button
                    onClick={() => triggerOpen()}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground bg-muted/50 border border-border rounded-full hover:bg-muted hover:text-foreground transition-colors w-full md:w-64 lg:w-80 group"
                >
                    <Search className="w-4 h-4" />
                    <span className="flex-1 text-left">{t('都市名・病院名・診療科で探す', 'Search by city, clinic, or specialty')}</span>
                    <kbd className="hidden md:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100 group-hover:text-foreground">
                        <span className="text-xs">⌘</span>K
                    </kbd>
                </button>
            )}
        </>
    );
}
