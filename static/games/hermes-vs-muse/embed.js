// Auto-resize and GTM dataLayer bridge for the embedded "Quem é o Dono da Máquina?" game iframe.
(function () {
  var iframe = document.getElementById('ia-game-hermes-vs-muse');
  if (!iframe) return;

  var expectedOrigin;
  try {
    expectedOrigin = new URL(iframe.getAttribute('src') || '', window.location.href).origin;
  } catch (_) {
    return;
  }

  window.addEventListener('message', function (event) {
    if (event.origin !== expectedOrigin || event.source !== iframe.contentWindow) return;
    var data = event.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'ia-game-resize' && typeof data.height === 'number' && isFinite(data.height)) {
      var nextHeight = Math.max(480, Math.min(1800, Math.ceil(data.height)));
      iframe.style.height = nextHeight + 'px';
    }

    if (data.type === 'ia-game-event' && data.payload && typeof data.payload === 'object' && !Array.isArray(data.payload)) {
      if (!Array.isArray(window.dataLayer)) window.dataLayer = [];
      window.dataLayer.push(data.payload);
    }
  });
})();
