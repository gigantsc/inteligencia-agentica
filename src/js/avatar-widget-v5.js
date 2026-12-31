/**
 * Interactive falling-from-ceiling Avatar widget v5 (Hermes Assistant).
 * Features:
 * - LGPD consent checkbox in the Nome + E-mail lead form
 * - Auto-subscribes lead directly to Listmonk newsletter + full ao-vivo dataLayer parity
 * - Mobile walking mode seated flush on top of the fixed mobile CTA bar
 * - Spontaneous mobile community/channel invitation callout + right-side compreaqui offer mode
 */
const STYLE_ID = 'ia-avatar-style';
const ROOT_ID = 'iaAvatarRoot';

const DEFAULT_CONFIG = {
  basePath: '/static/images/avatar/',
  channelUrl: 'https://whatsapp.com/channel/0029Vb6EWVUJENyBISoLIj0Q',
  channelLabel: 'Participar do Canal',
  whatsappNumber: '5547984331647',
  enableListmonk: true,
  listmonkEndpoint: 'https://email.inteligenciaagentica.com.br/subscription/form',
  listmonkListUuid: '7b9cdf5f-ee62-45cf-98ce-4b1753c8554c',
};

const CRITICAL_FRAMES = [
  'fall-drop.webp',
  'fall-land.webp',
  'fall-getup.webp',
  'fall-dizzy.webp',
  'wave-1.webp',
  'wave-2.webp',
  'wave-3.webp',
  'breathe-0.webp',
];

const WALK_FRAMES = [
  ...Array.from({ length: 8 }, (_, i) => `walk-left-${i}.webp`),
  ...Array.from({ length: 8 }, (_, i) => `walk-right-${i}.webp`),
];

const COMPREAQUI_FRAMES = Array.from({ length: 8 }, (_, i) => `compreaqui-${i}.webp`);

const EXTRA_FRAMES = [
  'blink.webp',
  ...Array.from({ length: 8 }, (_, i) => `breathe-${i}.webp`),
  ...Array.from({ length: 8 }, (_, i) => `talk-${i}.webp`),
  ...Array.from({ length: 6 }, (_, i) => `approve-${i}.webp`),
  ...WALK_FRAMES,
];

const DESKTOP_MESSAGES = [
  'Opa, cheguei! 👋 Quer receber bastidores, automações e novidades no nosso canal oficial?',
  'Ficou com dúvida sobre os agentes ou quer ajuda para escolher? Clica em mim que te conecto no WhatsApp!',
];

const MINI_CALLOUTS = [
  'Oi! 👋',
  'Precisa de ajuda?',
  'Clique aqui! ✨',
];

const MOBILE_CHANNEL_CALLOUTS = [
  'Participe da comunidade grátis 🚀',
  'Entre no nosso canal do WhatsApp 📲',
  'Bastidores e agentes no canal ✨',
];

const MOBILE_OFFER_CALLOUTS = [
  'Aproveite a oferta! 🔥',
  'Adquira com desconto 👇',
  'Aproveite o 2º lote! ⏳',
  'Entre pra comunidade clicando aqui 👇',
];

const WIDGET_CSS = `
#${ROOT_ID} {
  position: fixed;
  right: 20px;
  bottom: 18px;
  z-index: 45;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
  pointer-events: none;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
}
#${ROOT_ID} * { box-sizing: border-box; }
#iaAvatarBubble, #iaAvatarFormModal, #iaAvatarSpriteWrap, #iaAvatarRestore, #iaAvatarMiniCallout {
  pointer-events: auto;
}
#iaAvatarBubble[hidden],
#iaAvatarFormModal[hidden],
#iaAvatarRestore[hidden],
#iaAvatarMiniCallout[hidden],
#iaAvatarSpriteWrap[hidden] {
  display: none !important;
}
#iaAvatarBubble {
  position: relative;
  width: 304px;
  max-width: calc(100vw - 24px);
  padding: 13px 15px 14px;
  border-radius: 16px;
  background: rgba(14, 14, 20, 0.94);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 77, 0, 0.45);
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.65), 0 0 24px rgba(255, 77, 0, 0.14);
  color: #f3f4f6;
  font-size: 13px;
  line-height: 1.45;
  transform-origin: bottom right;
  animation: ia-av-pop 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
#iaAvatarBubble::after {
  content: '';
  position: absolute;
  right: 46px;
  bottom: -7px;
  width: 12px;
  height: 12px;
  background: rgba(14, 14, 20, 0.94);
  border-right: 1px solid rgba(255, 77, 0, 0.45);
  border-bottom: 1px solid rgba(255, 77, 0, 0.45);
  transform: rotate(45deg);
}
.ia-av-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.ia-av-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #ff7a3d;
}
.ia-av-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #22c55e;
  box-shadow: 0 0 8px #22c55e;
}
.ia-av-close {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #9ca3af;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: color 150ms, border-color 150ms, background 150ms;
}
.ia-av-close:hover {
  color: #fff;
  border-color: rgba(255, 77, 0, 0.6);
  background: rgba(255, 77, 0, 0.16);
}
#iaAvatarBubbleText {
  margin: 0 0 11px 0;
  color: #e5e7eb;
}
.ia-av-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ia-av-btn-primary, .ia-av-btn-secondary {
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 11px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  transition: filter 160ms, transform 160ms, border-color 160ms;
}
.ia-av-btn-primary {
  background: #ff4d00;
  color: #ffffff;
  border: 1px solid #ff4d00;
}
.ia-av-btn-primary:hover { filter: brightness(1.1); transform: translateY(-1px); }
.ia-av-btn-secondary {
  background: rgba(255, 255, 255, 0.06);
  color: #f3f4f6;
  border: 1px solid rgba(255, 255, 255, 0.16);
}
.ia-av-btn-secondary:hover {
  border-color: rgba(255, 77, 0, 0.6);
  background: rgba(255, 77, 0, 0.12);
}

#iaAvatarMiniCallout {
  position: fixed;
  left: 0;
  bottom: calc(var(--ia-av-ground, 69px) + 104px);
  z-index: 46;
  max-width: calc(100vw - 16px);
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border-radius: 999px;
  background: rgba(14, 14, 20, 0.96);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border: 1.5px solid rgba(255, 77, 0, 0.82);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.65), 0 0 16px rgba(255, 77, 0, 0.28);
  color: #ffffff;
  font-size: 12px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transform: translate3d(var(--ia-mc-x, 0px), 0, 0);
  animation: ia-av-glow 2.2s ease-in-out infinite;
}
#iaAvatarMiniCallout.ia-av-offer {
  background: linear-gradient(135deg, rgba(255, 77, 0, 0.96) 0%, rgba(217, 56, 0, 0.96) 100%);
  border-color: #ffd0b5;
  color: #ffffff;
  font-size: 11.5px;
  padding: 7px 11px;
  animation: ia-av-offer-glow 1.8s ease-in-out infinite;
}
#iaAvatarMiniCallout.ia-av-offer .ia-av-dot {
  background: #ffffff;
  box-shadow: 0 0 8px #ffffff;
}
#iaAvatarMiniCallout.ia-av-channel {
  background: linear-gradient(135deg, rgba(16, 122, 68, 0.96) 0%, rgba(12, 86, 52, 0.96) 100%);
  border-color: rgba(74, 222, 128, 0.9);
  color: #ffffff;
  font-size: 11.5px;
  padding: 7px 11px;
  animation: ia-av-channel-glow 1.9s ease-in-out infinite;
}
#iaAvatarMiniCallout.ia-av-channel .ia-av-dot {
  background: #86efac;
  box-shadow: 0 0 8px #86efac;
}
#iaAvatarMiniCallout .ia-av-dot {
  flex-shrink: 0;
  animation: ia-av-pulse 1.4s ease-in-out infinite;
}

#iaAvatarFormModal {
  width: 336px;
  max-width: calc(100vw - 24px);
  padding: 16px;
  border-radius: 18px;
  background: rgba(12, 12, 18, 0.97);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(255, 77, 0, 0.55);
  box-shadow: 0 24px 56px rgba(0, 0, 0, 0.78), 0 0 28px rgba(255, 77, 0, 0.18);
  color: #f3f4f6;
  animation: ia-av-pop 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
#iaAvatarFormModal h4 {
  margin: 0 0 4px 0;
  font-size: 15px;
  font-weight: 800;
  color: #ffffff;
}
.ia-av-sub {
  margin: 0 0 12px 0;
  font-size: 12px;
  line-height: 1.4;
  color: #9ca3af;
}
.ia-av-field {
  margin-bottom: 10px;
}
.ia-av-field label {
  display: block;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #d1d5db;
  margin-bottom: 4px;
}
.ia-av-field input {
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.05);
  color: #ffffff;
  font-size: 13px;
  outline: none;
  transition: border-color 150ms, background 150ms;
}
.ia-av-field input:focus {
  border-color: #ff4d00;
  background: rgba(255, 255, 255, 0.08);
}
.ia-av-lgpd {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 4px 0 11px 0;
  font-size: 11.5px;
  line-height: 1.38;
  color: #cbd5e1;
  cursor: pointer;
}
.ia-av-lgpd input[type="checkbox"] {
  width: 16px;
  height: 16px;
  margin: 1px 0 0 0;
  accent-color: #ff4d00;
  flex-shrink: 0;
  cursor: pointer;
}
#iaAvatarFormError {
  margin: 0 0 10px 0;
  font-size: 12px;
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.35);
  border-radius: 8px;
  padding: 7px 10px;
}
#iaAvatarFormError[hidden], #iaAvatarSuccessBox[hidden] { display: none !important; }
#iaAvatarSubmit {
  width: 100%;
  height: 42px;
  border-radius: 11px;
  border: 0;
  background: linear-gradient(135deg, #25d366 0%, #16a34a 100%);
  color: #052e16;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition: filter 160ms, transform 160ms;
}
#iaAvatarSubmit:hover { filter: brightness(1.06); transform: translateY(-1px); }
.ia-av-modal-channel {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  margin-top: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 77, 0, 0.45);
  background: rgba(255, 77, 0, 0.1);
  color: #ffb38a;
  font-size: 12px;
  font-weight: 700;
  text-decoration: none;
  transition: background 150ms, border-color 150ms;
}
.ia-av-modal-channel:hover {
  background: rgba(255, 77, 0, 0.2);
  border-color: rgba(255, 77, 0, 0.78);
}
#iaAvatarSuccessBox {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(34, 197, 94, 0.12);
  border: 1px solid rgba(34, 197, 94, 0.35);
  font-size: 12.5px;
  color: #dcfce7;
}
#iaAvatarDirectWa {
  display: inline-flex;
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 9px;
  background: #25d366;
  color: #052e16;
  font-weight: 800;
  font-size: 12px;
  text-decoration: none;
}

#iaAvatarSpriteWrap {
  position: relative;
  width: 136px;
  height: 157px;
  opacity: 0;
  will-change: transform, opacity;
}
#iaAvatarBtn {
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: block;
  transform-origin: bottom center;
}
#iaAvatarImg {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.55));
  user-select: none;
  -webkit-user-drag: none;
}
#iaAvatarHideBtn {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 20px;
  height: 20px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(14, 14, 20, 0.85);
  color: #9ca3af;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  opacity: 0.72;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: opacity 150ms, color 150ms;
}
#iaAvatarHideBtn:hover { opacity: 1; color: #fff; }
#iaAvatarRestore {
  padding: 8px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 77, 0, 0.5);
  background: rgba(14, 14, 20, 0.92);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
}

@media (min-width: 1024px) {
  #iaAvatarMiniCallout {
    display: none !important;
  }
}

@media (max-width: 1023px) {
  #${ROOT_ID} {
    right: 0;
    left: 0;
    bottom: 0;
    align-items: flex-end;
  }
  #iaAvatarBubble {
    display: none !important;
  }
  #iaAvatarSpriteWrap {
    position: fixed;
    left: 0;
    right: auto;
    bottom: var(--ia-av-ground, 69px);
    width: 86px;
    height: 100px;
    z-index: 45;
  }
  #iaAvatarFormModal {
    position: fixed;
    left: 12px;
    right: 12px;
    bottom: calc(var(--ia-av-ground, 69px) + 12px);
    margin: 0 auto;
    width: auto;
    max-width: 360px;
    max-height: calc(100vh - 120px);
    max-height: calc(100dvh - 120px);
    overflow-y: auto;
    z-index: 47;
  }
  #iaAvatarRestore {
    position: fixed;
    right: 12px;
    bottom: calc(var(--ia-av-ground, 69px) + 8px);
    z-index: 45;
  }
}

@keyframes ia-av-pop {
  from { opacity: 0; transform: translateY(10px) scale(0.94); }
  to { opacity: 1; transform: none; }
}
@keyframes ia-av-glow {
  0%, 100% { box-shadow: 0 10px 24px rgba(0, 0, 0, 0.65), 0 0 14px rgba(255, 77, 0, 0.28); }
  50% { box-shadow: 0 12px 28px rgba(0, 0, 0, 0.72), 0 0 24px rgba(255, 77, 0, 0.58); }
}
@keyframes ia-av-offer-glow {
  0%, 100% { box-shadow: 0 10px 26px rgba(0, 0, 0, 0.65), 0 0 16px rgba(255, 120, 40, 0.48); }
  50% { box-shadow: 0 14px 32px rgba(0, 0, 0, 0.76), 0 0 28px rgba(255, 160, 90, 0.85); }
}
@keyframes ia-av-channel-glow {
  0%, 100% { box-shadow: 0 10px 26px rgba(0, 0, 0, 0.65), 0 0 16px rgba(34, 197, 94, 0.38); }
  50% { box-shadow: 0 14px 32px rgba(0, 0, 0, 0.76), 0 0 28px rgba(74, 222, 128, 0.72); }
}
@keyframes ia-av-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(1.3); }
}
`;

function sanitizeText(value, maxLen) {
  return String(value || '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function sanitizeHttpUrl(rawUrl, fallbackUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''), window.location.origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch (e) {}
  return fallbackUrl;
}

function preloadFrames(basePath, files, timeoutMs = 2500) {
  let capId = 0;
  const loaders = files.map(
    (name) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = resolve;
        img.onerror = resolve;
        img.src = basePath + name;
      })
  );
  const cap = new Promise((resolve) => {
    capId = window.setTimeout(resolve, timeoutMs);
  });
  return Promise.race([
    Promise.all(loaders).then(() => {
      if (capId) window.clearTimeout(capId);
    }),
    cap,
  ]);
}

function pushDataLayer(payload) {
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  } catch (e) {}
}

function isMobileViewport() {
  return window.innerWidth < 1024;
}

function measureMobileGroundBottom() {
  const bar = document.querySelector('div[class*="lg:hidden"].fixed.bottom-0');
  const h = bar ? bar.getBoundingClientRect().height : 72;
  // Offset 3px for the sprite's 3% bottom alpha margin so feet rest flush on the bar
  return Math.max(0, Math.round(h > 0 ? h - 3 : 69));
}

const MOBILE_SPRITE_W = 86;

function getMobileBuyButtonZone() {
  const maxX = Math.max(8, window.innerWidth - MOBILE_SPRITE_W - 8);
  const btn = document.querySelector('div[class*="lg:hidden"].fixed.bottom-0 a[href="#oferta"]');
  if (btn) {
    const rect = btn.getBoundingClientRect();
    if (rect.width > 0) {
      const targetX = Math.max(8, Math.min(maxX, Math.round(rect.left + rect.width / 2 - MOBILE_SPRITE_W / 2)));
      const rightZoneMinX = Math.max(Math.round(rect.left - 14), Math.round(maxX * 0.55));
      return { targetX, rightZoneMinX, maxX };
    }
  }
  return {
    targetX: Math.max(8, window.innerWidth - MOBILE_SPRITE_W - 16),
    rightZoneMinX: Math.round(maxX * 0.55),
    maxX,
  };
}

/**
 * Mounts and runs the interactive Hermes Assistant avatar widget v4.
 */
export function initAvatarWidget(customConfig = {}) {
  if (window.__iaAvatar && typeof window.__iaAvatar.destroy === 'function') {
    window.__iaAvatar.destroy();
  }

  const cfg = Object.assign({}, DEFAULT_CONFIG, window.iaAvatarConfig || {}, customConfig);
  const rawBase = typeof cfg.basePath === 'string' && cfg.basePath.trim() ? cfg.basePath.trim() : DEFAULT_CONFIG.basePath;
  const basePath = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const safeChannelUrl = sanitizeHttpUrl(cfg.channelUrl, DEFAULT_CONFIG.channelUrl);
  const safeChannelLabel = sanitizeText(cfg.channelLabel, 60) || DEFAULT_CONFIG.channelLabel;
  const safeListmonkEndpoint = sanitizeHttpUrl(cfg.listmonkEndpoint, DEFAULT_CONFIG.listmonkEndpoint);
  const rawUuids = Array.isArray(cfg.listmonkListUuids) ? cfg.listmonkListUuids : [cfg.listmonkListUuid];
  const parsedUuids = rawUuids.map((u) => sanitizeText(u, 64)).filter(Boolean);
  const listUuids = parsedUuids.length > 0 ? parsedUuids : [DEFAULT_CONFIG.listmonkListUuid];

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = WIDGET_CSS;
    document.head.appendChild(style);
  }

  // O index.html já traz um `#iaAvatarRoot` mínimo no HTML inicial (com o <img> do sprite,
  // width/height e fetchpriority="high"), para o navegador descobrir/baixar o frame do
  // avatar durante o parse em vez de esperar este módulo. Aqui o root existente é
  // reaproveitado e o innerHTML completo substitui o markup semente — como ele está
  // `hidden`, nada é pintado antes da hora e a sequência de queda continua idêntica.
  const root = document.getElementById(ROOT_ID) || document.createElement('div');
  root.id = ROOT_ID;
  root.setAttribute('aria-live', 'polite');
  root.innerHTML = `
    <div id="iaAvatarFormModal" role="dialog" aria-modal="false" aria-label="Falar com especialista no WhatsApp" hidden>
      <div class="ia-av-header">
        <span class="ia-av-badge"><span class="ia-av-dot"></span> Atendimento Rápido</span>
        <button type="button" id="iaAvatarFormClose" class="ia-av-close" aria-label="Fechar formulário">&times;</button>
      </div>
      <h4>Quer ajuda para começar?</h4>
      <p class="ia-av-sub">Preencha seu nome e e-mail para falar direto com nosso time no WhatsApp.</p>
      <form id="iaAvatarLeadForm" novalidate>
        <div class="ia-av-field">
          <label for="iaAvatarName">Seu nome *</label>
          <input id="iaAvatarName" name="name" type="text" required minlength="2" maxlength="80" autocomplete="name" placeholder="Ex.: João Silva">
        </div>
        <div class="ia-av-field">
          <label for="iaAvatarEmail">Seu melhor e-mail *</label>
          <input id="iaAvatarEmail" name="email" type="email" required maxlength="120" autocomplete="email" placeholder="voce@empresa.com.br">
        </div>
        <label class="ia-av-lgpd">
          <input type="checkbox" id="iaAvatarLgpd" name="lgpd" required>
          <span>Concordo em receber a newsletter da Inteligência Agêntica por e-mail e contato via WhatsApp, conforme a LGPD.</span>
        </label>
        <p id="iaAvatarFormError" hidden></p>
        <button type="submit" id="iaAvatarSubmit">Ir para o WhatsApp &rarr;</button>
        <a id="iaAvatarModalChannelLink" class="ia-av-modal-channel" href="#" target="_blank" rel="noopener noreferrer"></a>
      </form>
      <div id="iaAvatarSuccessBox" hidden>
        <div>Perfeito! Seu cadastro na newsletter foi enviado e está tudo pronto para conversar com nosso vendedor no WhatsApp:</div>
        <a id="iaAvatarDirectWa" href="#" target="_blank" rel="noopener noreferrer">Abrir WhatsApp agora &rarr;</a>
      </div>
    </div>

    <div id="iaAvatarBubble" hidden>
      <div class="ia-av-header">
        <span class="ia-av-badge"><span class="ia-av-dot"></span> Assistente IA</span>
        <button type="button" id="iaAvatarBubbleClose" class="ia-av-close" aria-label="Minimizar balão">&times;</button>
      </div>
      <p id="iaAvatarBubbleText"></p>
      <div class="ia-av-actions">
        <a id="iaAvatarChannelBtn" class="ia-av-btn-primary" href="#" target="_blank" rel="noopener noreferrer"></a>
        <button type="button" id="iaAvatarHelpBtn" class="ia-av-btn-secondary">Quero ajuda</button>
      </div>
    </div>

    <button type="button" id="iaAvatarMiniCallout" hidden data-mode="help" aria-label="Abrir atendimento">
      <span class="ia-av-dot"></span>
      <span id="iaAvatarMiniText">Oi! 👋</span>
    </button>

    <div id="iaAvatarSpriteWrap" hidden>
      <button type="button" id="iaAvatarBtn" aria-label="Falar com assistente da Inteligência Agêntica">
        <img id="iaAvatarImg" alt="Assistente Inteligência Agêntica" width="260" height="301" decoding="async">
      </button>
      <button type="button" id="iaAvatarHideBtn" aria-label="Ocultar assistente" title="Ocultar assistente">&times;</button>
    </div>

    <button type="button" id="iaAvatarRestore" hidden>💬 Assistente IA</button>
  `;
  if (!root.isConnected) document.body.appendChild(root);

  const elBubble = root.querySelector('#iaAvatarBubble');
  const elBubbleText = root.querySelector('#iaAvatarBubbleText');
  const btnBubbleClose = root.querySelector('#iaAvatarBubbleClose');
  const btnChannel = root.querySelector('#iaAvatarChannelBtn');
  const btnHelp = root.querySelector('#iaAvatarHelpBtn');
  const elMiniCallout = root.querySelector('#iaAvatarMiniCallout');
  const elMiniText = root.querySelector('#iaAvatarMiniText');
  const elModal = root.querySelector('#iaAvatarFormModal');
  const btnFormClose = root.querySelector('#iaAvatarFormClose');
  const elForm = root.querySelector('#iaAvatarLeadForm');
  const inputName = root.querySelector('#iaAvatarName');
  const inputEmail = root.querySelector('#iaAvatarEmail');
  const inputLgpd = root.querySelector('#iaAvatarLgpd');
  const elFormError = root.querySelector('#iaAvatarFormError');
  const modalChannelLink = root.querySelector('#iaAvatarModalChannelLink');
  const elSuccessBox = root.querySelector('#iaAvatarSuccessBox');
  const linkDirectWa = root.querySelector('#iaAvatarDirectWa');
  const elSpriteWrap = root.querySelector('#iaAvatarSpriteWrap');
  const btnAvatar = root.querySelector('#iaAvatarBtn');
  const imgAvatar = root.querySelector('#iaAvatarImg');
  const btnHide = root.querySelector('#iaAvatarHideBtn');
  const btnRestore = root.querySelector('#iaAvatarRestore');

  btnChannel.href = safeChannelUrl;
  btnChannel.textContent = safeChannelLabel;
  modalChannelLink.href = safeChannelUrl;
  modalChannelLink.textContent = `🚀 ${safeChannelLabel} (Comunidade Gratuita) →`;
  imgAvatar.src = `${basePath}fall-drop.webp`;

  let state = 'waiting';
  let destroyed = false;
  let dropTriggered = false;
  let bubbleDismissed = false;
  let formOpen = false;
  let messageIndex = 0;
  let miniIndex = 0;
  let miniMode = 'help';
  let offerIndex = 0;
  let channelIndex = 0;
  let leftPauseCount = 0;
  let currentFrame = 'fall-drop.webp';
  let lastWhatsappUrl = '';

  let mobileX = getMobileBuyButtonZone().targetX;
  let mobileDir = -1; // start walking left across the bottom bar after first offer
  let groundBottom = measureMobileGroundBottom();
  let lastMobile = isMobileViewport();

  const timers = new Set();
  const intervals = new Set();
  let dropRaf = 0;
  let walkRaf = 0;
  let cookieObserver = null;

  const setTimer = (fn, ms) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  };

  const clearSpriteTimers = () => {
    for (const id of timers) window.clearTimeout(id);
    timers.clear();
    for (const id of intervals) window.clearInterval(id);
    intervals.clear();
    if (dropRaf) {
      window.cancelAnimationFrame(dropRaf);
      dropRaf = 0;
    }
    if (walkRaf) {
      window.cancelAnimationFrame(walkRaf);
      walkRaf = 0;
    }
  };

  const setFrame = (name) => {
    if (destroyed) return;
    currentFrame = name;
    imgAvatar.src = `${basePath}${name}`;
  };

  const resetMiniCalloutMode = () => {
    miniMode = 'help';
    elMiniCallout.dataset.mode = 'help';
    elMiniCallout.classList.remove('ia-av-offer', 'ia-av-channel');
    elMiniCallout.setAttribute('aria-label', 'Abrir atendimento');
  };

  const positionMiniCallout = () => {
    if (!isMobileViewport() || elMiniCallout.hidden) return;
    const vw = window.innerWidth;
    const pillW = elMiniCallout.offsetWidth || 120;
    const desired = mobileX + MOBILE_SPRITE_W / 2 - pillW / 2;
    const clamped = Math.max(8, Math.min(vw - pillW - 8, desired));
    elMiniCallout.style.setProperty('--ia-mc-x', `${Math.round(clamped)}px`);
  };

  const setMiniCalloutContent = (text, mode = 'help') => {
    if (!isMobileViewport() || formOpen || state === 'hidden') return;
    elBubble.hidden = true;
    miniMode = mode === 'offer' || mode === 'channel' ? mode : 'help';
    elMiniCallout.dataset.mode = miniMode;
    elMiniCallout.classList.toggle('ia-av-offer', miniMode === 'offer');
    elMiniCallout.classList.toggle('ia-av-channel', miniMode === 'channel');
    const ariaAction =
      miniMode === 'offer'
        ? 'Aproveitar oferta e ir para a seção de compra'
        : miniMode === 'channel'
          ? 'Participar do canal oficial da comunidade no WhatsApp'
          : 'Abrir atendimento';
    elMiniText.textContent = text;
    // O texto visível muda (Oi!, Precisa de ajuda?, oferta, canal). O aria-label tem de
    // CONTER o texto visível, senão o axe acusa label-content-name-mismatch — por isso
    // ele é composto a partir do texto atual em vez de ser fixo.
    elMiniCallout.setAttribute('aria-label', `${text} — ${ariaAction}`);
    elMiniCallout.hidden = false;
    positionMiniCallout();
  };

  const syncMobileGround = () => {
    groundBottom = measureMobileGroundBottom();
    root.style.setProperty('--ia-av-ground', `${groundBottom}px`);
    if (isMobileViewport()) {
      const maxX = Math.max(8, window.innerWidth - MOBILE_SPRITE_W - 8);
      mobileX = Math.min(Math.max(8, mobileX), maxX);
      if (state !== 'falling' && state !== 'waiting' && state !== 'hidden') {
        elSpriteWrap.style.transform = `translate3d(${mobileX}px, 0, 0)`;
      }
      positionMiniCallout();
    } else {
      resetMiniCalloutMode();
      elMiniCallout.hidden = true;
      if (state !== 'falling') {
        elSpriteWrap.style.transform = '';
      }
    }
  };

  const showMiniCallout = () => {
    if (!isMobileViewport() || formOpen || state === 'hidden') return;
    setMiniCalloutContent(MINI_CALLOUTS[miniIndex % MINI_CALLOUTS.length], 'help');
  };

  const squash = () => {
    if (typeof btnAvatar.animate !== 'function') return;
    btnAvatar.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1.14, 0.84)' },
        { transform: 'scale(0.94, 1.07)' },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 380, easing: 'ease-out' }
    );
  };

  const startDesktopIdleLoop = () => {
    if (destroyed || state === 'hidden' || state === 'falling' || state === 'landing') return;
    state = 'idle';
    let step = 0;
    const id = window.setInterval(() => {
      if (destroyed || state !== 'idle') return;
      step = (step + 1) % 8;
      setFrame(`breathe-${step}.webp`);
    }, 260);
    intervals.add(id);

    const scheduleBlink = () => {
      setTimer(() => {
        if (destroyed || state !== 'idle') return;
        setFrame('blink.webp');
        setTimer(() => {
          if (state === 'idle') setFrame('breathe-0.webp');
          scheduleBlink();
        }, 140);
      }, 3400 + Math.floor(Math.random() * 2200));
    };
    scheduleBlink();
  };

  const startMiniCalloutCycle = () => {
    const id = window.setInterval(() => {
      if (
        destroyed ||
        !isMobileViewport() ||
        formOpen ||
        state === 'hidden' ||
        state === 'buyOffer' ||
        state === 'channelInvite' ||
        miniMode !== 'help'
      ) {
        return;
      }
      miniIndex = (miniIndex + 1) % MINI_CALLOUTS.length;
      setMiniCalloutContent(MINI_CALLOUTS[miniIndex], 'help');
    }, 3200);
    intervals.add(id);
  };

  const startMobileWalkCycle = (options = { startWithOffer: false }) => {
    if (destroyed || !isMobileViewport() || formOpen || state === 'hidden') return;
    clearSpriteTimers();
    syncMobileGround();
    showMiniCallout();
    startMiniCalloutCycle();

    const startMobileBuyOffer = () => {
      if (destroyed || !isMobileViewport() || formOpen || state === 'hidden') return;
      state = 'buyOffer';
      const zone = getMobileBuyButtonZone();
      if (mobileX < zone.rightZoneMinX) {
        mobileX = zone.targetX;
      }
      elSpriteWrap.style.transform = `translate3d(${mobileX}px, 0, 0)`;

      setMiniCalloutContent(MOBILE_OFFER_CALLOUTS[offerIndex % MOBILE_OFFER_CALLOUTS.length], 'offer');

      let step = 0;
      setFrame('compreaqui-0.webp');
      const offerInt = window.setInterval(() => {
        if (destroyed || state !== 'buyOffer') return;
        step = (step + 1) % COMPREAQUI_FRAMES.length;
        setFrame(`compreaqui-${step}.webp`);
      }, 260);
      intervals.add(offerInt);

      setTimer(() => {
        if (destroyed || state !== 'buyOffer') return;
        offerIndex = (offerIndex + 1) % MOBILE_OFFER_CALLOUTS.length;
        setMiniCalloutContent(MOBILE_OFFER_CALLOUTS[offerIndex], 'offer');
      }, 2300);

      setTimer(() => {
        window.clearInterval(offerInt);
        intervals.delete(offerInt);
        if (destroyed || !isMobileViewport() || formOpen || state === 'hidden') return;
        offerIndex = (offerIndex + 1) % MOBILE_OFFER_CALLOUTS.length;
        setMiniCalloutContent(MINI_CALLOUTS[miniIndex % MINI_CALLOUTS.length], 'help');
        mobileDir = -1;
        beginWalk(-1);
      }, 4600);
    };

    const startMobileChannelInvite = (nextDir) => {
      if (destroyed || !isMobileViewport() || formOpen || state === 'hidden') return;
      state = 'channelInvite';
      setMiniCalloutContent(MOBILE_CHANNEL_CALLOUTS[channelIndex % MOBILE_CHANNEL_CALLOUTS.length], 'channel');

      let step = 0;
      setFrame('talk-0.webp');
      const talkInt = window.setInterval(() => {
        if (destroyed || state !== 'channelInvite') return;
        setFrame(`talk-${step % 8}.webp`);
        step++;
      }, 200);
      intervals.add(talkInt);

      setTimer(() => {
        window.clearInterval(talkInt);
        intervals.delete(talkInt);
        if (destroyed || !isMobileViewport() || formOpen || state === 'hidden') return;
        channelIndex = (channelIndex + 1) % MOBILE_CHANNEL_CALLOUTS.length;
        setMiniCalloutContent(MINI_CALLOUTS[miniIndex % MINI_CALLOUTS.length], 'help');
        beginWalk(nextDir);
      }, 3800);
    };

    const pauseBetweenWalks = (nextDir) => {
      if (destroyed || !isMobileViewport() || formOpen || state === 'hidden') return;
      const zone = getMobileBuyButtonZone();
      if (mobileX >= zone.rightZoneMinX) {
        startMobileBuyOffer();
        return;
      }

      const showChannelInvite = leftPauseCount % 2 === 0;
      leftPauseCount++;
      if (showChannelInvite) {
        startMobileChannelInvite(nextDir);
        return;
      }

      state = 'idle';
      setMiniCalloutContent(MINI_CALLOUTS[miniIndex % MINI_CALLOUTS.length], 'help');
      let bStep = 0;
      const bInt = window.setInterval(() => {
        if (destroyed || state !== 'idle') return;
        setFrame(`breathe-${bStep % 8}.webp`);
        bStep++;
      }, 260);
      intervals.add(bInt);

      setTimer(() => {
        window.clearInterval(bInt);
        intervals.delete(bInt);
        beginWalk(nextDir);
      }, 2400 + Math.floor(Math.random() * 1000));
    };

    const beginWalk = (dir) => {
      if (destroyed || !isMobileViewport() || formOpen || state === 'hidden') return;
      mobileDir = dir;
      state = dir < 0 ? 'walkingLeft' : 'walkingRight';
      setMiniCalloutContent(MINI_CALLOUTS[miniIndex % MINI_CALLOUTS.length], 'help');

      let frameStep = 0;
      const frameInt = window.setInterval(() => {
        if (destroyed || (state !== 'walkingLeft' && state !== 'walkingRight')) return;
        const prefix = state === 'walkingLeft' ? 'walk-left' : 'walk-right';
        setFrame(`${prefix}-${frameStep % 8}.webp`);
        frameStep++;
      }, 120);
      intervals.add(frameInt);

      let lastTs = performance.now();
      const segmentMs = 3200 + Math.floor(Math.random() * 2200);
      const startedAt = lastTs;

      const stepWalk = (ts) => {
        if (destroyed || (state !== 'walkingLeft' && state !== 'walkingRight')) return;
        const dt = Math.min(2.5, Math.max(0.5, (ts - lastTs) / 16.67));
        lastTs = ts;
        const zone = getMobileBuyButtonZone();
        mobileX += mobileDir * 0.95 * dt;

        let hitEdge = false;
        let arrivedOfferZone = false;
        if (mobileDir < 0 && mobileX <= 8) {
          mobileX = 8;
          mobileDir = 1;
          hitEdge = true;
        } else if (mobileDir > 0 && mobileX >= zone.targetX) {
          mobileX = zone.targetX;
          mobileDir = -1;
          hitEdge = true;
          arrivedOfferZone = true;
        } else if (mobileX >= zone.maxX) {
          mobileX = zone.maxX;
          mobileDir = -1;
          hitEdge = true;
          arrivedOfferZone = true;
        }

        elSpriteWrap.style.transform = `translate3d(${mobileX}px, 0, 0)`;
        positionMiniCallout();

        if (hitEdge || ts - startedAt >= segmentMs) {
          walkRaf = 0;
          window.clearInterval(frameInt);
          intervals.delete(frameInt);
          if (arrivedOfferZone) {
            startMobileBuyOffer();
          } else {
            pauseBetweenWalks(mobileDir);
          }
          return;
        }
        walkRaf = window.requestAnimationFrame(stepWalk);
      };
      walkRaf = window.requestAnimationFrame(stepWalk);
    };

    if (options && options.startWithOffer) {
      startMobileBuyOffer();
    } else {
      beginWalk(mobileDir);
    }
  };

  const playDesktopTalkBurst = (msgText) => {
    if (destroyed || state === 'hidden') return;
    clearSpriteTimers();
    resetMiniCalloutMode();
    elMiniCallout.hidden = true;
    elSpriteWrap.style.transform = '';
    state = 'talking';
    if (!bubbleDismissed && !formOpen) {
      elBubbleText.textContent = msgText;
      elBubble.hidden = false;
    }
    let step = 0;
    const talkInt = window.setInterval(() => {
      if (destroyed || state !== 'talking') return;
      setFrame(`talk-${step % 8}.webp`);
      step++;
    }, 180);
    intervals.add(talkInt);

    setTimer(() => {
      window.clearInterval(talkInt);
      intervals.delete(talkInt);
      startDesktopIdleLoop();
      scheduleNextDesktopMessage();
    }, 2400);
  };

  const scheduleNextDesktopMessage = () => {
    setTimer(() => {
      if (destroyed || isMobileViewport() || state === 'hidden' || formOpen || bubbleDismissed) return;
      messageIndex = (messageIndex + 1) % DESKTOP_MESSAGES.length;
      playDesktopTalkBurst(DESKTOP_MESSAGES[messageIndex]);
    }, 9000);
  };

  const runLandingSequence = () => {
    if (destroyed) return;
    state = 'landing';
    squash();
    setFrame('fall-land.webp');
    setTimer(() => {
      setFrame('fall-getup.webp');
      setTimer(() => {
        setFrame('fall-dizzy.webp');
        setTimer(() => {
          setFrame('wave-1.webp');
          setTimer(() => {
            setFrame('wave-2.webp');
            setTimer(() => {
              setFrame('wave-3.webp');
              setTimer(() => {
                const postFrames = isMobileViewport() ? [...EXTRA_FRAMES, ...COMPREAQUI_FRAMES] : EXTRA_FRAMES;
                preloadFrames(basePath, postFrames, 4000);
                if (formOpen) {
                  syncMobileGround();
                  startDesktopIdleLoop();
                } else if (isMobileViewport()) {
                  startMobileWalkCycle({ startWithOffer: true });
                } else {
                  elSpriteWrap.style.transform = '';
                  messageIndex = 0;
                  playDesktopTalkBurst(DESKTOP_MESSAGES[0]);
                }
              }, 220);
            }, 220);
          }, 220);
        }, 440);
      }, 360);
    }, 320);
  };

  const startDrop = async () => {
    if (destroyed || dropTriggered) return;
    dropTriggered = true;
    if (cookieObserver) {
      cookieObserver.disconnect();
      cookieObserver = null;
    }

    const toPreload = isMobileViewport()
      ? [...CRITICAL_FRAMES, ...COMPREAQUI_FRAMES, ...WALK_FRAMES.slice(0, 4)]
      : CRITICAL_FRAMES;
    await preloadFrames(basePath, toPreload, 2500);
    if (destroyed) return;

    clearSpriteTimers();
    syncMobileGround();
    state = 'falling';
    setFrame('fall-drop.webp');
    elSpriteWrap.hidden = false;
    elSpriteWrap.style.opacity = '1';

    const mob = isMobileViewport();
    if (mob) {
      mobileX = getMobileBuyButtonZone().targetX;
    }

    let y = -(window.innerHeight + 160);
    let vy = 2;
    let lastTs = performance.now();
    elSpriteWrap.style.transform = isMobileViewport()
      ? `translate3d(${mobileX}px, ${y}px, 0)`
      : `translate3d(0, ${y}px, 0)`;

    const tick = (ts) => {
      if (destroyed || state !== 'falling') return;
      const dt = Math.min(2.5, Math.max(0.5, (ts - lastTs) / 16.67));
      lastTs = ts;
      vy += 1.35 * dt;
      y += vy * dt;
      const mobNow = isMobileViewport();
      if (y >= 0) {
        elSpriteWrap.style.transform = mobNow ? `translate3d(${mobileX}px, 0, 0)` : 'translate3d(0, 0, 0)';
        dropRaf = 0;
        runLandingSequence();
        return;
      }
      elSpriteWrap.style.transform = mobNow ? `translate3d(${mobileX}px, ${y}px, 0)` : `translate3d(0, ${y}px, 0)`;
      dropRaf = window.requestAnimationFrame(tick);
    };
    dropRaf = window.requestAnimationFrame(tick);
  };

  const openForm = () => {
    if (destroyed) return;
    formOpen = true;
    elBubble.hidden = true;
    resetMiniCalloutMode();
    elMiniCallout.hidden = true;
    elFormError.hidden = true;
    elSuccessBox.hidden = true;
    elForm.hidden = false;
    elModal.hidden = false;

    squash();
    if (state !== 'falling' && state !== 'landing') {
      clearSpriteTimers();
      state = 'reacting';
      let step = 0;
      const appInt = window.setInterval(() => {
        if (destroyed || state !== 'reacting') return;
        if (step >= 6) {
          window.clearInterval(appInt);
          intervals.delete(appInt);
          startDesktopIdleLoop();
          return;
        }
        setFrame(`approve-${step}.webp`);
        step++;
      }, 90);
      intervals.add(appInt);
    }

    pushDataLayer({ event: 'avatar_form_open', avatar_source: 'hermes_assistant' });
    setTimer(() => inputName.focus(), 60);
  };

  const closeForm = () => {
    formOpen = false;
    elModal.hidden = true;
    if (state === 'hidden' || state === 'falling' || state === 'landing') return;
    if (isMobileViewport()) {
      startMobileWalkCycle({ startWithOffer: false });
    } else if (!bubbleDismissed) {
      if (!elBubbleText.textContent) {
        elBubbleText.textContent = DESKTOP_MESSAGES[messageIndex];
      }
      elBubble.hidden = false;
      scheduleNextDesktopMessage();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && formOpen) closeForm();
  };
  const onResize = () => {
    const mob = isMobileViewport();
    syncMobileGround();
    if (mob !== lastMobile) {
      lastMobile = mob;
      if (dropTriggered && state !== 'hidden' && state !== 'falling' && state !== 'landing') {
        clearSpriteTimers();
        if (mob) {
          elBubble.hidden = true;
          preloadFrames(basePath, [...COMPREAQUI_FRAMES, ...WALK_FRAMES.slice(0, 4)], 2500);
          if (!formOpen) startMobileWalkCycle({ startWithOffer: false });
        } else {
          resetMiniCalloutMode();
          elMiniCallout.hidden = true;
          if (!formOpen) playDesktopTalkBurst(DESKTOP_MESSAGES[messageIndex]);
        }
      }
    }
  };
  document.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResize, { passive: true });

  btnAvatar.addEventListener('click', openForm);
  elMiniCallout.addEventListener('click', () => {
    if (isMobileViewport() && miniMode === 'offer') {
      pushDataLayer({
        event: 'avatar_offer_click',
        offer_message: elMiniText.textContent || '',
        lead_source: 'avatar_widget_mobile',
      });
      const oferta = document.getElementById('oferta');
      if (oferta && typeof oferta.scrollIntoView === 'function') {
        oferta.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.location.hash = '#oferta';
      }
      return;
    }
    if (isMobileViewport() && miniMode === 'channel') {
      pushDataLayer({
        event: 'avatar_channel_click',
        channel_url: safeChannelUrl,
        lead_source: 'avatar_widget_mobile_callout',
      });
      const chWin = window.open('', '_blank');
      if (chWin) {
        try {
          chWin.opener = null;
          chWin.location.href = safeChannelUrl;
        } catch (err) {}
      } else {
        window.location.assign(safeChannelUrl);
      }
      return;
    }
    openForm();
  });
  btnHelp.addEventListener('click', openForm);
  btnFormClose.addEventListener('click', closeForm);

  btnBubbleClose.addEventListener('click', () => {
    bubbleDismissed = true;
    elBubble.hidden = true;
  });

  const onChannelClick = () => {
    pushDataLayer({
      event: 'avatar_channel_click',
      channel_url: safeChannelUrl,
    });
  };
  btnChannel.addEventListener('click', onChannelClick);
  modalChannelLink.addEventListener('click', onChannelClick);

  btnHide.addEventListener('click', () => {
    clearSpriteTimers();
    state = 'hidden';
    formOpen = false;
    elBubble.hidden = true;
    resetMiniCalloutMode();
    elMiniCallout.hidden = true;
    elModal.hidden = true;
    elSpriteWrap.hidden = true;
    btnRestore.hidden = false;
  });

  btnRestore.addEventListener('click', () => {
    btnRestore.hidden = true;
    state = 'idle';
    elSpriteWrap.hidden = false;
    elSpriteWrap.style.opacity = '1';
    bubbleDismissed = false;
    syncMobileGround();
    if (isMobileViewport()) {
      startMobileWalkCycle({ startWithOffer: false });
    } else {
      playDesktopTalkBurst(DESKTOP_MESSAGES[messageIndex]);
    }
  });

  elForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = sanitizeText(inputName.value, 80);
    const email = sanitizeText(inputEmail.value, 120);

    if (name.length < 2) {
      elFormError.textContent = 'Por favor, informe seu nome (mínimo 2 letras).';
      elFormError.hidden = false;
      inputName.focus();
      return;
    }
    if (!isValidEmail(email)) {
      elFormError.textContent = 'Por favor, informe um e-mail válido.';
      elFormError.hidden = false;
      inputEmail.focus();
      return;
    }
    if (!inputLgpd.checked) {
      elFormError.textContent = 'Para continuar, marque a caixa de consentimento conforme a LGPD.';
      elFormError.hidden = false;
      inputLgpd.focus();
      return;
    }

    elFormError.hidden = true;
    const cleanPhone = String(cfg.whatsappNumber || '').replace(/\D/g, '');
    const msg = `Olá! Meu nome é ${name} (${email}). Estava no site da Inteligência Agêntica e quero ajuda para começar!`;
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    lastWhatsappUrl = waUrl;

    const nameParts = name.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || name;
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';

    try {
      const leadData = {
        nome: firstName,
        sobrenome: lastName,
        whatsapp: '',
        email,
        origem: 'avatar_widget',
        data: new Date().toISOString(),
      };
      localStorage.setItem('ia_last_lead', JSON.stringify(leadData));
    } catch (err) {}

    if (cfg.enableListmonk && safeListmonkEndpoint && listUuids.length > 0) {
      const formParams = new URLSearchParams();
      formParams.set('nonce', '');
      formParams.set('email', email);
      formParams.set('name', name);
      for (const uuid of listUuids) {
        formParams.append('l', uuid);
      }
      fetch(safeListmonkEndpoint, {
        method: 'POST',
        mode: 'no-cors',
        credentials: 'omit',
        keepalive: true,
        body: formParams,
      }).catch(() => {});
      pushDataLayer({
        event: 'avatar_newsletter_submit',
        newsletter_endpoint: safeListmonkEndpoint,
        list_uuids: listUuids.slice(),
        lead_source: 'avatar_widget',
      });
    }

    linkDirectWa.href = waUrl;
    elForm.hidden = true;
    elSuccessBox.hidden = false;

    const opened = window.open('', '_blank');
    if (opened) {
      try {
        opened.opener = null;
        opened.location.href = waUrl;
      } catch (err) {}
    }

    const leadPayload = {
      form_id: 'avatarLeadForm',
      form_name: 'Avatar Assistente WhatsApp',
      lead_name: name,
      lead_first_name: firstName,
      lead_last_name: lastName,
      lead_email: email,
      lead_phone: '',
      lead_whatsapp: '',
      lead_source: 'avatar_widget',
      lgpd_consent: true,
      newsletter_opt_in: !!cfg.enableListmonk,
      page_path: window.location.pathname,
      page_url: window.location.href,
      user_data: {
        email,
        address: {
          first_name: firstName,
          last_name: lastName,
        },
      },
    };

    pushDataLayer(Object.assign({ event: 'generate_lead' }, leadPayload));

    if (opened) {
      pushDataLayer(
        Object.assign(
          {
            event: 'lead_form_submitted',
            event_category: 'Lead',
            event_action: 'Form Submission',
            event_label: 'Avatar Assistente WhatsApp',
          },
          leadPayload
        )
      );
    } else {
      let redirected = false;
      const redirectToWa = () => {
        if (!redirected && !destroyed) {
          redirected = true;
          window.location.assign(waUrl);
        }
      };
      pushDataLayer(
        Object.assign(
          {
            event: 'lead_form_submitted',
            event_category: 'Lead',
            event_action: 'Form Submission',
            event_label: 'Avatar Assistente WhatsApp',
            eventCallback: redirectToWa,
            eventTimeout: 800,
          },
          leadPayload
        )
      );
      setTimer(redirectToWa, 800);
    }

    pushDataLayer({
      event: 'avatar_whatsapp_redirect',
      lead_source: 'avatar_widget',
      whatsapp_number: cleanPhone,
    });
  });

  // Start drop after cookie banner closes (or 1600ms if already closed; 6500ms max fallback)
  const banner = document.getElementById('cookie-consent-banner');
  const isBannerOpen = () => banner && window.getComputedStyle(banner).display !== 'none';

  if (isBannerOpen() && 'MutationObserver' in window) {
    cookieObserver = new MutationObserver(() => {
      if (!isBannerOpen()) {
        setTimer(startDrop, 350);
      }
    });
    cookieObserver.observe(banner, { attributes: true, attributeFilter: ['style', 'class'] });
    setTimer(startDrop, 6500);
  } else {
    setTimer(startDrop, 1600);
  }

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    clearSpriteTimers();
    if (cookieObserver) {
      cookieObserver.disconnect();
      cookieObserver = null;
    }
    document.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', onResize);
    root.remove();
    if (window.__iaAvatar && window.__iaAvatar.destroy === destroy) {
      delete window.__iaAvatar;
    }
  };

  const api = {
    getState: () => ({
      state,
      isMobile: isMobileViewport(),
      x: Math.round(mobileX),
      groundBottom,
      formOpen,
      bubbleOpen: !elBubble.hidden,
      miniCalloutOpen: !elMiniCallout.hidden,
      miniMode,
      miniText: elMiniText.textContent || '',
      offerIndex,
      channelIndex,
      currentFrame,
      lgpdChecked: !!inputLgpd.checked,
      messageIndex,
      lastWhatsappUrl,
    }),
    openForm,
    closeForm,
    replayDrop: () => {
      dropTriggered = false;
      bubbleDismissed = false;
      btnRestore.hidden = true;
      startDrop();
    },
    getLastWhatsappUrl: () => lastWhatsappUrl,
    destroy,
  };

  window.__iaAvatar = api;
  return api;
}
