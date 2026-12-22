import { consultationDepartments } from '@/lib/departments';
import { publishedClinics } from '@/lib/catalog';
import {
    getCityDisplayName,
    getCityHref,
    getCitySlug,
    getContinentSlug,
    getCountrySlug,
} from '@/lib/slugs';
import { countryLabel } from '@/lib/seo';
import { Clinic } from '@/types';

export interface SymptomDef {
    key: string;
    title: string;
    shortTitle: string;
    description: string;
    appointmentQuestion: string;
    advice: string[];
    warningSigns: string[];
}

export const SYMPTOMS: SymptomDef[] = [
    {
        key: 'fever',
        appointmentQuestion: 'I have a fever. Should I use a separate entrance?',
        title: '発熱・かぜ症状',
        shortTitle: '発熱',
        description: '発熱・のどの痛み・せきなどのかぜ症状で相談する際の候補となる日本語対応の病院',
        advice: [
            '症状が始まった日時、測った体温、せきや下痢の有無を伝えてください。体温だけで受診の必要性は判断できません。',
            '滞在国や移動日、虫刺されの有無、使った薬の名前を医師に伝えてください。',
        ],
        warningSigns: ['高熱が続く', '呼吸が苦しい・胸痛がある', '意識がぼんやりしている', '嘔吐や下痢で水分が取れない', '首が硬い・けいれんがある'],
    },
    {
        key: 'stomach',
        appointmentQuestion: 'I have stomach pain. Can I see a doctor today?',
        title: '腹痛・食あたり・消化器の不調',
        shortTitle: '腹痛・食あたり',
        description: '腹痛・下痢・嘔吐・食あたりで相談する際の候補となる日本語対応の病院',
        advice: [
            '痛む場所、始まった時間、食べたものや飲んだ水、同じ食事をした人の体調を伝えてください。',
            '嘔吐や下痢の回数、水分をとれているか、血が混じるかも伝えてください。',
        ],
        warningSigns: ['血便・黒い便が出る', '激しい腹痛が続く', '水分がまったく取れない', '尿がほとんど出ない', '発熱を伴う激しい下痢'],
    },
    {
        key: 'dental',
        appointmentQuestion: 'I have a toothache. Do you have a dental appointment available today?',
        title: '歯の痛み・歯科治療',
        shortTitle: '歯痛',
        description: '歯痛・詰め物が取れた・歯を折ったときの相談先候補となる日本語対応の歯科',

        advice: [
            'いつからどの歯が痛いか、腫れや発熱の有無、直前の治療やけがについて伝えてください。',
            '歯が抜けたり折れたりしたときは、すぐに現地の歯科へ連絡し、受傷時刻と乳歯か永久歯かを伝えて指示を受けてください。',
        ],
        warningSigns: ['顔や首が腫れてきた', '発熱を伴う歯痛', '口が開けにくい', 'ケガで歯が抜けた・ぐらつく'],
    },
    {
        key: 'skin',
        appointmentQuestion: 'Can I book an appointment for a skin problem?',
        title: '皮膚トラブル・発疹・アレルギー',
        shortTitle: '皮膚症状',
        description: '発疹・かゆみ・虫刺され・やけどなど皮膚トラブルで相談する際の候補となる日本語対応の病院',

        advice: [
            '発疹が出始めた場所や時刻、広がり方、直前の食品・薬・虫刺されを伝えてください。',
            '急に唇や舌、のどが腫れた場合や呼吸が苦しいときは、すぐに現地の救急へ連絡してください。',
        ],
        warningSigns: ['発疹が急速に全身へ広がる', '唇・舌・のどが腫れる', '呼吸困難がある', '発熱を伴う発疹', '水ぶくれや皮膚の剥離'],
    },
    {
        key: 'injury',
        appointmentQuestion: 'I have an injury. Can you treat it at this location?',
        title: 'ケガ・骨折・外傷',
        shortTitle: 'ケガ・骨折',
        description: '転倒・切り傷・骨折・捻挫などのケガで相談する際の候補となる日本語対応の病院',
        advice: [
            'けがの時刻、転倒や衝突の状況、頭を打ったか、出血やしびれがあるかを伝えてください。',
            '事故現場から救急要請をするときは、現在地、目印、けが人の人数を伝えてください。',
        ],
        warningSigns: ['明らかな変形・骨が見える', '出血が止まらない', '頭を強く打った', '手足が動かせない・しびれる', '痛みが強く歩けない'],
    },
    {
        key: 'child',
        appointmentQuestion: 'Can a pediatrician see my child today?',
        title: '子どもの急病・発熱',
        shortTitle: '子どもの急病',
        description: '子どもの発熱・ケガ・体調不良で相談する際の候補となる日本語対応の小児科・病院',

        advice: [
            '年齢・月齢、体重、発熱の経過、飲めた水分や尿の量、普段と違う様子を伝えてください。',
            '飲ませた薬の名前と量、時刻を伝えてください。予約時には、その年齢の子どもを診られるか確認してください。',
        ],
        warningSigns: ['水分が取れずぐったりしている', 'けいれんを起こした', '呼吸が早い・苦しそう', '尿が著しく少ない', '3か月未満の赤ちゃんの発熱'],
    },
    {
        key: 'ent',
        appointmentQuestion: 'Can I see an ear, nose and throat specialist today?',
        title: '耳・鼻・のどの症状',
        shortTitle: '耳鼻症状',
        description: '耳痛・聞こえにくい・のどの痛み・鼻血などで相談する際の候補となる日本語対応の耳鼻科',

        advice: [
            '聞こえにくくなった時刻や左右の違い、痛みやめまい、直近の飛行機搭乗・潜水について伝えてください。',
            '急に聞こえなくなった場合は、直ちに医療機関に相談してください。',
        ],
        warningSigns: ['突然聞こえなくなった', '激しいめまい・耳鳴り', '唾も飲み込めないのどの痛み', '鼻血が止まらない', '耳から膿や血が出る'],
    },
    {
        key: 'eye',
        appointmentQuestion: 'Can I see an eye doctor today?',
        title: '目の痛み・目のトラブル',
        shortTitle: '目の症状',
        description: '目の痛み・充血・ものもらい・視力低下で相談する際の候補となる日本語対応の眼科',

        advice: [
            '見え方の変化が始まった時刻、片目か両目か、コンタクトレンズの使用や外傷の有無を伝えてください。',
            '突然の視力低下、視野の欠け、目のけががある場合は、緊急の診療が必要になるため、すぐに医療機関に相談してください。',
        ],
        warningSigns: ['突然視力が落ちた・見えにくい', '激しい目の痛み・頭痛・吐き気', '目に強い光を見た後の痛み', 'ケガで目を負傷した', 'コンタクト装用中の強い痛み'],
    },
    {
        key: 'women',
        appointmentQuestion: 'Can I make an appointment with a gynecologist?',
        title: '女性の症状・婦人科',
        shortTitle: '婦人科系',
        description: '生理痛・膀胱炎・妊娠関連など女性の症状で相談する際の候補となる日本語対応の婦人科',

        advice: [
            '痛みや出血の有無と始まった時刻、妊娠の可能性や妊娠週数、これまでの検査や服薬について伝えてください。',
            '産科や妊娠中の相談に対応できるかは、施設により異なります。受診先にご確認ください。',
        ],
        warningSigns: ['妊娠中の出血・腹痛', '激しい下腹痛', '発熱を伴う排尿痛・腰痛', '性行為後の強い痛みや出血'],
    },
    {
        key: 'mental',
        appointmentQuestion: 'Can I arrange a mental health consultation in Japanese?',
        title: 'こころの不調・不眠・パニック',
        shortTitle: 'メンタル',
        description: '不眠・不安・パニック症状・メンタルの不調で相談する際の候補となる日本語対応の医療機関',

        advice: [
            'いつから眠れないか、食事や日常生活への影響、服用中の薬と残りの日数を伝えてください。',
            '自分や周囲の人の安全を保てないときは、すぐに現地の救急へ連絡し、身近な人にも助けを求めてください。',
        ],
        warningSigns: ['自傷・自殺の考えが出てきた', 'パニック発作が繰り返される', '数日間ほとんど眠れていない', '幻覚や妄想がある'],
    },
];

export const SYMPTOM_BY_KEY = new Map(SYMPTOMS.map((s) => [s.key, s]));

export function matchSymptom(clinic: Clinic, def: SymptomDef) {
    return consultationDepartments(clinic.specialties, def.key).length > 0;
}

export interface SymptomCity {
    slug: string;
    city: string;
    displayCity: string;
    country: string;
    countryJa: string;
    continent: string;
    continentSlug: string;
    countrySlug: string;
    cityHref: string;
    clinics: Clinic[];
}

let cityIndex: Map<string, SymptomCity> | null = null;

export function getSymptomCityIndex() {
    if (cityIndex) return cityIndex;
    cityIndex = new Map();
    for (const clinic of publishedClinics) {
        const slug = getCitySlug(clinic.city);
        const existing = cityIndex.get(slug);
        if (existing) {
            existing.clinics.push(clinic);
        } else {
            cityIndex.set(slug, {
                slug,
                city: clinic.city,
                displayCity: getCityDisplayName(clinic.city),
                country: clinic.country,
                countryJa: countryLabel(clinic.country),
                continent: clinic.continent,
                continentSlug: getContinentSlug(clinic.continent),
                countrySlug: getCountrySlug(clinic.country),
                cityHref: getCityHref(clinic.continent, clinic.country, clinic.city),
                clinics: [clinic],
            });
        }
    }
    return cityIndex;
}

export function parseSymptomSlug(slug: string): { citySlug: string; symptom: SymptomDef } | null {
    const byLengthDesc = [...SYMPTOMS].sort((a, b) => b.key.length - a.key.length);
    for (const def of byLengthDesc) {
        const suffix = `-${def.key}`;
        if (slug.endsWith(suffix)) {
            return { citySlug: slug.slice(0, slug.length - suffix.length), symptom: def };
        }
    }
    return null;
}

export function symptomSlug(citySlug: string, symptomKey: string) {
    return `${citySlug}-${symptomKey}`;
}

export function getSymptomParams() {
    const params: { slug: string }[] = [];
    const cities = getSymptomCityIndex();
    for (const [citySlug, city] of cities) {
        for (const def of SYMPTOMS) {
            const matched = city.clinics.filter((c) => matchSymptom(c, def));
            if (matched.length > 0) {
                params.push({ slug: symptomSlug(citySlug, def.key) });
            }
        }
    }
    return params;
}

export function getSymptomPageData(slug: string) {
    const parsed = parseSymptomSlug(slug);
    if (!parsed) return null;
    const city = getSymptomCityIndex().get(parsed.citySlug);
    if (!city) return null;
    const clinics = city.clinics.filter((c) => matchSymptom(c, parsed.symptom));
    if (clinics.length === 0) return null;
    return { city, symptom: parsed.symptom, clinics };
}

export function getSymptomLinksForCity(citySlug: string) {
    const city = getSymptomCityIndex().get(citySlug);
    if (!city) return [];
    return SYMPTOMS.map((def) => ({
        def,
        count: city.clinics.filter((c) => matchSymptom(c, def)).length,
        href: `/symptom/${symptomSlug(citySlug, def.key)}`,
    })).filter((item) => item.count > 0);
}
