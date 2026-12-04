'use strict';
// =========================================================
// ОКНО «СКАЧАТЬ ИГРУ»: приложения для Windows и Mac из релиза на GitHub
// =========================================================
const DOWNLOADS = {
    windows: {
        title: 'Windows 10/11, 64 бита (Intel или AMD)', file: 'NEON-DASH-Windows-Setup.exe', size: 116, zip: 'NEON-DASH-Windows.zip',
        steps: [
            'Файл NEON-DASH-Windows-Setup.exe сохранится в папку «Загрузки».',
            'Запустите его двойным щелчком. Если появится синее окно защиты: «Подробнее», затем «Выполнить в любом случае». У приложения нет платной подписи издателя.',
            'В установщике нажмите «Далее» и выберите папку кнопкой «Обзор». По умолчанию это ваша папка программ, права администратора не нужны.',
            'Игра появится на рабочем столе и в меню «Пуск». Удаляется через «Параметры», «Приложения».'
        ]
    },
    macArm: { title: 'Mac: Apple Silicon (M1 и новее)', file: 'NEON-DASH-Mac-Apple-Silicon.zip', size: 120 },
    macIntel: { title: 'Mac: процессор Intel', file: 'NEON-DASH-Mac-Intel.zip', size: 127 }
};
const macSteps = file => [
    `Файл ${file} сохранится в папку «Загрузки».`,
    'Откройте его двойным щелчком (Safari распаковывает сам) и перетащите «NEON DASH» в папку «Программы».',
    'Запустите NEON DASH из «Программ» или Launchpad.',
    'Если Mac не разрешит открыть: «Системные настройки», «Конфиденциальность и безопасность», внизу «Всё равно открыть». Приложение не заверено в Apple.'
];

function openDownloadModal() {
    document.getElementById('downloadModal')?.remove();
    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    };
    const root = el('div', 'ui-interactive fixed inset-0 z-50 bg-black/80 flex items-start sm:items-center justify-center p-4 overflow-y-auto');
    root.id = 'downloadModal';
    const box = el('div', 'w-full max-w-xl rounded-3xl bg-slate-950 border-2 border-cyan-400/60 p-5 text-left space-y-3 my-auto');
    box.append(el('h2', 'text-xl font-black text-cyan-300 text-center', 'Скачать игру'));
    box.append(el('p', 'text-sm text-slate-300 text-center', 'Выберите свой компьютер. Игра ставится как отдельное приложение и работает без интернета.'));
    const info = el('div', 'space-y-2');
    const buttons = el('div', 'grid gap-2');
    const pick = (label, action, className = 'bg-slate-800 border-slate-600 text-slate-100') => {
        const b = el('button', `neon-btn w-full px-4 py-3 rounded-2xl border-2 font-black text-sm ${className}`, label);
        b.type = 'button';
        b.addEventListener('click', action);
        return b;
    };
    const show = (key) => {
        const item = DOWNLOADS[key];
        const link = el('a', 'block text-center w-full px-4 py-3 rounded-2xl bg-lime-400 text-slate-950 font-black text-sm', `Скачать: ${item.title} (около ${item.size} МБ)`);
        link.href = `https://github.com/${REPO}/releases/latest/download/${item.file}`;
        const list = el('ol', 'list-decimal pl-5 space-y-1 text-sm text-slate-200');
        for (const step of item.steps || macSteps(item.file)) list.append(el('li', '', step));
        const extra = [];
        if (item.zip) {
            const zip = el('a', 'block text-center text-sm font-bold text-cyan-300 underline', 'Без установки: скачать архив (распаковать в свою папку и запустить «NEON DASH.exe»)');
            zip.href = `https://github.com/${REPO}/releases/latest/download/${item.zip}`;
            extra.push(zip);
        }
        info.replaceChildren(link, list, ...extra, el('p', 'text-xs text-slate-400', 'Прогресс в приложении хранится отдельно от прогресса на сайте.'));
    };
    const chooseMac = () => info.replaceChildren(
        el('p', 'text-sm font-bold text-slate-200', 'Какой у вас Mac? Меню Apple, «Об этом Mac»: если написано «Чип Apple M…», это Apple Silicon.'),
        pick('Apple Silicon (M1, M2, M3, M4 и новее)', () => show('macArm'), 'bg-cyan-950 border-cyan-400 text-cyan-100'),
        pick('Intel', () => show('macIntel'))
    );
    buttons.className = 'grid grid-cols-2 gap-2';
    buttons.append(pick('Windows', () => show('windows')), pick('MacBook / Mac', chooseMac));
    box.append(buttons, info, pick('Закрыть', () => root.remove()));
    root.append(box);
    root.addEventListener('click', e => { if (e.target === root) root.remove(); });
    document.body.append(root);
}

// В самом приложении скачивать нечего
if (location.protocol === 'neondash:') document.getElementById('menuDownloadBtn')?.classList.add('hidden');
window.addEventListener('keydown', (e) => {
    const open = document.getElementById('downloadModal');
    if (!open || e.code === 'Tab' || e.code === 'Enter') return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape') open.remove();
}, true);
