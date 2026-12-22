// A consultation is only a candidate when the named department is listed.
// Keep the same exclusion rules for symptom pages and free-text search.
export function departments(values: string[]) {
    return Array.from(new Set(values.flatMap(value => value.split(/[／/、]/))
        .map(s => s.trim().replace(/^[※・]+/, '').split(/[（(]/)[0].replace(/[）)]$/, '').trim())
        .filter(s => s && !/除く|以外|未対応|なし|不可|健診|健康診断/.test(s))));
}

export function dentalDepartment(name: string) {
    return /歯科|歯内療法|歯周病/.test(name);
}

export function generalDepartment(name: string) {
    return /^(?:(?:一般|総合)?内科|一般診療|総合診療|家庭医|各種GP|GP\b)/.test(name)
        || /総合病院/.test(name) || name === '総合';
}

export function consultationDepartments(values: string[], key: string) {
    return departments(values).filter(name => {
        switch (key) {
            case 'fever': return generalDepartment(name) || /^救急/.test(name);
            case 'stomach': return generalDepartment(name) || /^(消化器(?!外科)|胃腸|救急)/.test(name);
            case 'dental': return dentalDepartment(name);
            case 'child': return /^小児科/.test(name);
            case 'injury': return /^(救急|整形外科|一般外科|外科)/.test(name);
            case 'skin': return /皮膚科|アレルギー/.test(name);
            case 'women': return /産婦人科|産科|婦人科|女性外来/.test(name);
            case 'mental': return /精神科|心療内科|メンタル/.test(name);
            case 'eye': return /眼科/.test(name);
            case 'ent': return /耳鼻/.test(name);
            default: return false;
        }
    });
}
