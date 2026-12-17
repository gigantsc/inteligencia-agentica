// Safe GTM / GA4 dataLayer telemetry helper for Inteligência Agêntica games.
(function () {
  function sanitizeValue(val) {
    if (val === null || val === undefined) return undefined;
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      return Number.isNaN(val) ? undefined : val;
    }
    try {
      return String(val);
    } catch (_) {
      return '[unserializable]';
    }
  }

  function sanitizePayload(payload) {
    const out = {};
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return out;
    for (const key of Object.keys(payload)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype' || key === 'event' || key === 'game_id') continue;
      const clean = sanitizeValue(payload[key]);
      if (clean !== undefined) out[key] = clean;
    }
    return out;
  }

  /**
   * Dispatches a structured analytics event to window.dataLayer (GA4/GTM)
   * and mirrors it via postMessage when embedded inside an iframe.
   */
  window.trackEvent = function trackEvent(eventName, payload) {
    if (typeof eventName !== 'string' || !eventName.trim()) return null;
    const cleanName = eventName.trim();
    const gameId = window.GAME_SCENARIO_PACK?.id || 'hermes-vs-muse';
    const eventObj = {
      ...sanitizePayload(payload),
      event: cleanName,
      game_id: gameId,
    };

    try {
      if (!Array.isArray(window.dataLayer)) {
        window.dataLayer = [];
      }
      window.dataLayer.push(eventObj);
    } catch (_) {
      // Ignore locked/read-only dataLayer in sandboxed previews.
    }

    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: 'ia-game-event', event: cleanName, payload: eventObj },
          '*',
        );
      }
    } catch (_) {
      // Cross-origin postMessage safety guard.
    }

    return eventObj;
  };
})();
