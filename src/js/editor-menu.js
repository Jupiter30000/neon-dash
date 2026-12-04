'use strict';
// =========================================================
// МЕНЮ ОБЪЕКТА ПО ПРАВОЙ КНОПКЕ (на телефоне — долгое нажатие)
// =========================================================
const EditorMenu = (() => {
    let menu = null;

    function close() {
        if (menu) menu.remove();
        menu = null;
    }

    // Орбы из выделения: правый клик по выделенному орбу меняет сразу все выделенные
    const selectedOrbs = () => editorObjects.filter(o => editorSelection.has(o) && o.type.startsWith('orb_'));

    function setMultiActivate(value) {
        const orbs = selectedOrbs();
        if (!orbs.length) return;
        pushUndo();
        for (const o of orbs) {
            if (value) o.multi = true;
            else delete o.multi;
        }
        commitEditor();
        showToast(value ? 'Мульти-активация включена: орб срабатывает на каждое нажатие' : 'Мульти-активация выключена: орб срабатывает один раз');
    }

    function items() {
        const list = [];
        const orbs = selectedOrbs();
        if (orbs.length) {
            const on = orbs.every(o => o.multi);
            list.push([`Мульти-активация: ${on ? 'ВКЛ' : 'ВЫКЛ'}`, () => setMultiActivate(!on)]);
        }
        const picked = editorObjects.filter(o => editorSelection.has(o));
        // Массив в массиве — ряд коротких кнопок
        if (picked.some(canTurn)) {
            list.push([['Влево 90°', () => turnEditorObjects(-90)], ['Влево 45°', () => turnEditorObjects(-45)], ['Вправо 45°', () => turnEditorObjects(45)], ['Вправо 90°', () => turnEditorObjects(90)]]);
            list.push([['Зеркало по горизонтали', () => flipEditorObjects('x')], ['Зеркало по вертикали', () => flipEditorObjects('y')]]);
        }
        if (picked.some(o => colorParts(o.type))) {
            list.push(['Цвет...', openEditorColors]);
            list.push([['Копировать цвет', copyEditorColor], ['Вставить цвет', pasteEditorColor]]);
        }
        list.push(['Свойства', () => { if (editorPanel !== 'props') toggleEditorProps(); }]);
        list.push(['Дублировать', duplicateEditorSelection]);
        list.push(['Удалить', deleteEditorSelection]);
        return list;
    }

    function open(x, y) {
        close();
        menu = document.createElement('div');
        menu.setAttribute('role', 'menu');
        menu.style.cssText = 'position:fixed;z-index:60;display:flex;flex-direction:column;gap:4px;width:300px;max-height:calc(100vh - 16px);overflow-y:auto;padding:6px;border-radius:14px;background:#020617f2;border:1px solid #22d3ee99;box-shadow:0 12px 32px #000a';
        const add = (parent, label, action, extra = '') => {
            const button = document.createElement('button');
            button.type = 'button';
            button.setAttribute('role', 'menuitem');
            button.textContent = label;
            button.style.cssText = `text-align:left;padding:10px 12px;border-radius:10px;background:#1e293b;color:#f8fafc;font:700 13px Inter,sans-serif;cursor:pointer;${extra}`;
            button.addEventListener('click', () => { close(); action(); });
            parent.appendChild(button);
        };
        for (const item of items()) {
            if (!Array.isArray(item[0])) { add(menu, ...item); continue; }
            const row = document.createElement('div');
            row.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:4px';
            for (const [label, action] of item) add(row, label, action, 'padding:9px 8px;font-size:12px;text-align:center');
            menu.appendChild(row);
        }
        document.body.appendChild(menu);
        menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8))}px`;
        menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8))}px`;
    }

    if (editorCanvas) {
        editorCanvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            const hit = editorObjectAt(editorCellAt(e.clientX, e.clientY));
            if (!hit) return close();
            if (!editorSelection.has(hit)) editorSelection = new Set([hit]);
            updateEditorUi();
            drawEditorCanvas();
            open(e.clientX, e.clientY);
        });
    }
    window.addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target)) close(); }, true);
    window.addEventListener('keydown', (e) => {
        if (!menu) return;
        close();
        if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    window.addEventListener('blur', close);
    window.addEventListener('resize', close);

    return { close };
})();
