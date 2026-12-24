// la prova: monta la serata e basta. ?vai=<id> o #<id> salta a un manifesto, ?posto=H17 ci si siede
import { creaSerata } from './serata.js';
const S = window.SERATA = creaSerata(); window.MURO = S.muro; window.STORIA = S.storia;
const q = new URLSearchParams(location.search), posto = q.get('posto'), vai = q.get('vai') || location.hash.slice(1); if (vai || posto) history.scrollRestoration = 'manual';
if (posto) setTimeout(() => S.posti(posto), 60); else if (vai) setTimeout(() => S.vai(vai), 60);
addEventListener('click', (e) => { if (!e.target.closest('a[href="#posti"]')) return; e.preventDefault(); S.posti(); });
window.pronto = true;
