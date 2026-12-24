// la prova: monta la serata e basta. ?vai=<id> salta a un manifesto
import { creaSerata } from './serata.js';
const S = window.SERATA = creaSerata(); window.MURO = S.muro; window.STORIA = S.storia;
const vai = new URLSearchParams(location.search).get('vai'); if (vai) setTimeout(() => S.vai(vai), 400);
addEventListener('click', (e) => { if (!e.target.closest('a[href="#posti"]')) return; e.preventDefault(); S.posti(); });
window.pronto = true;
