// Tela cheia e deitada, mesmo com a rotação do celular travada
export const tela = {
  w: innerWidth, h: innerHeight, girado: false, livre: false, fino: matchMedia('(pointer:coarse)').matches, ouvir: null,
  mede() {
    const W = innerWidth, H = innerHeight, B = document.body, foco = /INPUT/.test(document.activeElement?.tagName || ''); this.girado = this.fino && !this.livre && !foco && H > W; this.w = this.girado ? H : W; this.h = this.girado ? W : H;
    B.classList.toggle('girado', this.girado); B.classList.toggle('retrato', this.h > this.w); B.classList.toggle('baixo', this.h <= 380 && this.w > this.h); B.style.width = this.w + 'px'; B.style.height = this.h + 'px'; const R = document.documentElement.style; R.setProperty('--vw', this.w / 100 + 'px'); R.setProperty('--vh', this.h / 100 + 'px'); this.ouvir?.();
  },
  // ponto do toque nas coordenadas do jogo
  p(e) { return this.girado ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; },
  get cheia() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  get pode() { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); },
  // chamar dentro de um toque; se o aparelho não deixar, o jogo segue normal
  async entra() { const d = document.documentElement; try { if (!this.cheia) await (d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen?.()); } catch {} try { await screen.orientation?.lock?.('landscape'); } catch {} this.mede(); },
  async sai() { try { await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen?.()); } catch {} this.mede(); }
};
for (const n of ['resize', 'orientationchange', 'fullscreenchange', 'webkitfullscreenchange', 'focusin', 'focusout']) addEventListener(n, () => { tela.mede(); setTimeout(() => tela.mede(), 260); });
