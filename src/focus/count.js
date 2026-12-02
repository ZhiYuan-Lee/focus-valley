// 专注山谷：匿名计数。只向 GoatCounter 报一个事件名（打开、开始、完成、提前结束、生成 / 保存分享卡），
// 不设 Cookie、不在浏览器里存任何编号，也不带来源页、屏幕尺寸和目标文字。
// GoatCounter 后台只开国家和浏览器语言（由它从请求里推算，IP 不保存），会话、来源页、屏幕尺寸、省市均已关闭。
// 本地开发、演示加速（?speed=）、浏览器开启“请勿追踪”或全局隐私控制时一律不发。
// Anonymous counts only: one event name per request, no cookies, no stored ids, no referrer or screen size.

// 留空即关闭计数；开通后填 GoatCounter 站点的计数地址，例如 'https://<站点代码>.goatcounter.com/count'
const ENDPOINT = 'https://zhiyuanlee.goatcounter.com/count';

const local = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname);
const demo = Number(new URLSearchParams(location.search).get('speed')) > 1;
const optedOut = navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;
const off = Boolean(window.valleyDesktop) || !ENDPOINT || local || demo || optedOut;

export function count(name) {
  if (off) return;
  const query = new URLSearchParams({ p: name, e: 'true', rnd: Math.random().toString(36).slice(2, 10) });
  try {
    fetch(`${ENDPOINT}?${query}`, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(() => {});
  } catch {}
}
