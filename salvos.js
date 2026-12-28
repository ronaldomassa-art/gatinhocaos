// Cinco jogos salvos neste aparelho
import { tela } from './tela.js';
const K = i => 'gatinho-do-caos-s' + i, VELHO = 'gatinho-do-caos-1', $ = s => document.querySelector(s), mem = [null, null, null, null, null], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const le = i => { try { const s = JSON.parse(localStorage.getItem(K(i))); if (s?.cfg) return s; } catch {} return mem[i]; };
export const grava = (i, s) => { mem[i] = s; try { localStorage.setItem(K(i), JSON.stringify(s)); return true; } catch { return false; } };
export const apaga = i => { mem[i] = null; try { localStorage.removeItem(K(i)); } catch {} };
// quem já jogava antes não perde nada: o jogo antigo vira o jogo 1
function herda() { try { const v = JSON.parse(localStorage.getItem(VELHO)); if (!v?.cfg) return; if (!le(0)) { const F = v.feitos || {}, O = ['fonte', 'casa0', 'prefeito', 'fogo2', 'feira', 'rato2']; let h = 0; while (h < O.length && F[O[h]]) h++; if (!h && v.nivel > 1) h = 1; grava(0, { ...v, hist: h }); } localStorage.removeItem(VELHO); } catch {} }
const tempo = s => { const m = Math.round((s || 0) / 60); return m < 1 ? 'agora há pouco' : m < 60 ? m + ' min de jogo' : `${m / 60 | 0} h ${m % 60} min`; };
export function escolheJogo(d, audio) {
  tela.mede();
  herda(); if (self.__teste && !self.__salvos) return Promise.resolve({ save: le(0), slot: 0 }); if (d?.save) return Promise.resolve({ save: d.save, slot: d.slot || 0 });
  return new Promise(ok => {
    const e = $('#salvos'), L = $('#slots'); let conf = -1; const pinta = () => { L.innerHTML = [0, 1, 2, 3, 4].map(i => { const s = le(i); if (!s) return `<button class="slot vazio" data-j="${i}"><i class="mais">+</i><b>Jogo ${i + 1}</b><span>Começar novo</span></button>`; const h = s.hist || 0; return `<div class="slot"><button class="ir" data-j="${i}"><i class="ft">${s.foto ? `<img src="${esc(s.foto)}" alt="">` : '🐱'}</i><b>${esc(s.cfg.nome)}</b><span>${h >= 12 ? 'História completa!' : `Missão ${h + 1} de 12`}${s.ng ? ` · volta ${s.ng + 1}` : ''}</span><u><s style="width:${Math.min(100, h / 12 * 100)}%"></s></u><small><q>★ ${Object.values(s.est || {}).reduce((x, y) => x + y, 0)}</q> · ${s.peixes || 0} peixinhos<br>${tempo(s.seg)}</small></button>${conf === i ? `<div class="cf"><b>Apagar ${esc(s.cfg.nome)}?</b><button data-sim="${i}">Apagar</button><button data-nao="1">Não</button></div>` : `<button class="lx" data-lx="${i}" aria-label="Apagar o jogo ${i + 1}"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13h32M19 13V8h10v5M13 13l2 28h18l2-28M21 21v12M27 21v12"/></svg></button>`}</div>`; }).join(''); };
    pinta(); $('#carrega').classList.add('fora'); e.classList.add('on'); L.onclick = q => { const b = q.target.closest('button'); if (!b) return; if (b.dataset.lx) { conf = +b.dataset.lx; return pinta(); } if (b.dataset.nao) { conf = -1; return pinta(); } if (b.dataset.sim) { apaga(+b.dataset.sim); conf = -1; return pinta(); } const i = +b.dataset.j; if (tela.fino) tela.entra(); audio.start(); audio.sfx('plim'); e.classList.remove('on'); $('#carrega').classList.remove('fora'); setTimeout(() => ok({ save: le(i), slot: i }), 60); };
  });
}
