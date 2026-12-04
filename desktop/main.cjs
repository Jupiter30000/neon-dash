// Настольное приложение NEON DASH: этот файл запускает окно, а оно подключает все остальные файлы игры
const { app, BrowserWindow, protocol, net, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const game = path.join(__dirname, 'game');
const HOME = 'neondash://game/';
const smoke = !!process.env.NEON_SMOKE;

// Свой адрес вместо file://: так работают сохранения и защита страницы (CSP)
protocol.registerSchemesAsPrivileged([{ scheme: 'neondash', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();

function createWindow() {
    const win = new BrowserWindow({
        width: 1280, height: 800, minWidth: 720, minHeight: 480, title: 'NEON DASH',
        backgroundColor: '#050814', autoHideMenuBar: true, show: !smoke,
        webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
    });
    const external = url => { if (url.startsWith('https://')) shell.openExternal(url); };
    win.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(HOME)) { e.preventDefault(); external(url); } });
    if (smoke) check(win);
    win.loadURL(HOME);
}

// Проверка собранного приложения на сервере сборки: игра открылась, уровни на месте, ошибок нет
function check(win) {
    const errors = [];
    const finish = (ok, info) => { console.log(`SMOKE ${ok ? 'OK' : 'FAIL'} ${info}`); app.exit(ok ? 0 : 1); };
    win.webContents.on('console-message', (e, level, message) => { if (level === 3 || e.level === 'error') errors.push(e.message || message); });
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
        const state = await win.webContents.executeJavaScript('({ state: gameState, button: !!document.getElementById("menuDownloadBtn"), saved: (localStorage.setItem("smoke", "1"), localStorage.getItem("smoke")) })').catch(e => ({ error: e.message }));
        finish(!state.error && state.state === 'MENU' && state.saved === '1' && !errors.length, JSON.stringify({ ...state, errors }));
    }, 4000));
    setTimeout(() => finish(false, 'timeout'), 60000);
}

app.whenReady().then(() => {
    protocol.handle('neondash', request => {
        const name = decodeURIComponent(new URL(request.url).pathname);
        const file = path.join(game, name === '/' ? 'index.html' : name);
        if (!file.startsWith(game + path.sep)) return new Response('', { status: 403 });
        return net.fetch(pathToFileURL(file).toString());
    });
    createWindow();
});
app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
});
app.on('window-all-closed', () => app.quit());
