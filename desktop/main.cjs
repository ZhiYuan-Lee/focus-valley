const { app, BrowserWindow, ipcMain, Notification, net, protocol, session, powerMonitor, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const origin = 'valley://app';
protocol.registerSchemesAsPrivileged([{ scheme: 'valley', privileges: {
  standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true,
} }]);
let win, alarm, deadline, notified;
let uiLanguage;
ipcMain.on('focus:languages', event => {
  event.returnValue = fromWindow(event) ? app.getPreferredSystemLanguages() : [];
});
ipcMain.on('focus:language', (event, language) => {
  if (fromWindow(event) && ['zh', 'en'].includes(language)) uiLanguage = language;
});
function clearAlarm() {
  clearTimeout(alarm);
  deadline = null;
}
function notifyComplete() {
  if (notified || !Notification.isSupported()) return;
  notified = true;
  const note = new Notification({ title: uiLanguage === 'en' ? 'Focus Valley' : '专注山谷', body: uiLanguage === 'en' ? 'Your focus session is complete. Come back to the valley.' : '本轮专注已完成。回来看看你的山谷吧。', silent: true });
  note.on('click', () => { if (win) { win.restore(); win.show(); } });
  note.show();
}
function fromWindow(event) {
  return win && event.senderFrame === win.webContents.mainFrame;
}
ipcMain.on('focus:state', (event, next) => {
  if (!fromWindow(event)) return;
  clearAlarm();
  if (next === 'completed') { notifyComplete(); return; }
  if (!Number.isSafeInteger(next)) return;
  notified = false;
  deadline = next;
  alarm = setTimeout(() => {
    notifyComplete();
    win?.webContents.send('focus:event', 'due');
  }, Math.max(0, deadline - Date.now()));
});
app.whenReady().then(async () => {
  const root = path.join(app.getAppPath(), 'dist');
  protocol.handle('valley', request => {
    const url = new URL(request.url);
    if (url.host !== 'app' || request.method !== 'GET') return new Response(null, { status: 403 });
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(root + path.sep)) return new Response(null, { status: 403 });
    return net.fetch(pathToFileURL(file).href);
  });
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*','https://*/*','ws://*/*','wss://*/*'] },
    (_details, callback) => callback({ cancel: true }));
  const allowDisplay = (contents, permission, url) =>
    contents === win?.webContents && typeof url === 'string' &&
    url.startsWith(origin + '/') && ['fullscreen', 'screen-wake-lock'].includes(permission);
  session.defaultSession.setPermissionCheckHandler((contents, permission, requestingOrigin) =>
    allowDisplay(contents, permission, requestingOrigin.endsWith('/') ? requestingOrigin : requestingOrigin + '/'));
  session.defaultSession.setPermissionRequestHandler((contents, permission, callback, details) =>
    callback(details.isMainFrame && allowDisplay(contents, permission, details.requestingUrl)));
  powerMonitor.on('suspend', () => {
    const now = Date.now();
    if (deadline && deadline > now) {
      clearAlarm();
      win?.webContents.send('focus:event', 'suspend', now);
    }
  });
  win = new BrowserWindow({ title: '专注山谷', width: 1140, height: 760, minWidth: 680, minHeight: 500,
    backgroundColor: '#e9e2d2', webPreferences: { preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, sandbox: true, nodeIntegration: false } });
  if (process.platform === 'darwin') require('./minimize.node')(win.getNativeWindowHandle());
  if (process.platform === 'win32') {
    win.removeMenu();
    // Windows associates toast notifications with the installed Start menu shortcut.
    const appId = 'com.focusvalley.desktop';
    app.setAppUserModelId(appId);
    const shortcut = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Focus Valley.lnk');
    try {
      const link = shell.readShortcutLink(shortcut);
      if (link.target.toLowerCase() === process.execPath.toLowerCase() && link.appUserModelId !== appId) {
        shell.writeShortcutLink(shortcut, 'update', { appUserModelId: appId });
      }
    } catch { /* A portable copy can run without an installed shortcut. */ }
  }
  app.on('activate', () => {
    if (win && !win.isVisible()) win.show();
  });
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === 'https://patch.gg/blendi/painted-valley') void shell.openExternal(url);
    return { action: 'deny' };
  });
  const syncVisibility = () => win?.webContents.send('focus:event',
    win.isMinimized() || !win.isVisible() ? 'hidden' : 'visible');
  for (const name of ['minimize', 'restore', 'hide', 'show']) win.on(name, syncVisibility);
  win.webContents.on('did-finish-load', syncVisibility);
  win.on('closed', () => { clearAlarm(); win = null; });
  await win.loadURL(origin + '/');
});
app.on('window-all-closed', () => app.quit());
