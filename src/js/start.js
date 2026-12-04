/* ==================================================================
   Dearloom · Start-up (loads last, so every part of the app is ready)
   ================================================================== */
account();
(async () => { await dlLoadDraft(); const link = new URLSearchParams(location.search).get('letter'); if (window.UNFOLD_EMBED) preview(window.UNFOLD_EMBED); else if (new URLSearchParams(location.search).has('preview')) openLink('preview'); else if (link && /^[\w-]+$/.test(link)) openLink(link); else if (readerRoute) preview(demo); else home(); })();
