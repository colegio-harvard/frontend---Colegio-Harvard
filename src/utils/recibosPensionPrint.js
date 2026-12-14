import { API_URL } from './constants';

const formatMonto = (n) => `S/. ${Number(n || 0).toFixed(2)}`;
const escapeHtml = (value) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const ticketCardHtml = (ticket) => {
  const pension = ticket?.pension || {};
  const alumno = ticket?.alumno || {};
  const registradoPor = ticket?.registrado_por || {};
  const verifyUrl = `${API_URL}/pensiones/ticket/${encodeURIComponent(ticket.codigo || '')}`;
  const filas = [
    ['Código', ticket.codigo],
    ['Fecha', ticket.fecha_pago],
    ['Alumno', alumno.nombre_completo],
    ['Cód. alumno', alumno.codigo_alumno],
    ['DNI', alumno.dni || '-'],
    ['Aula', alumno.aula || '-'],
    ['Concepto', pension.concepto],
    ['Monto', formatMonto(pension.monto_pagado_en_ticket)],
    ['Total', formatMonto(pension.monto_total)],
    ['Acumulado', formatMonto(pension.monto_pagado_acumulado)],
    ['Saldo', formatMonto(pension.saldo_pendiente)],
    ['Registro', registradoPor.nombre],
    ['Obs.', ticket.observacion || '-'],
  ];

  return `<section class="ticket"><div class="ticket-inner"><div class="head"><div><h1>Colegio Harvard</h1><h2>Recibo de pago</h2></div><div class="code">${escapeHtml(ticket.codigo)}</div></div><table>${filas.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join('')}</table><div class="verify"><strong>Verificación:</strong> ${escapeHtml(verifyUrl)}</div></div></section>`;
};

export const printSheetHtml = (tickets) => `<!doctype html>
<html><head><meta charset="utf-8" /><title>Recibos Colegio Harvard</title><style>
  @page { size: A4 portrait; margin: 8mm; } * { box-sizing: border-box; }
  body { margin: 0; color: #321818; font-family: Arial, sans-serif; background: #fff; }
  .sheet { display:grid; grid-template-columns:1fr 1fr; grid-auto-rows:138mm; gap:4mm; break-after:page; page-break-after:always; }
  .sheet:last-child { break-after:auto; page-break-after:auto; }
  .ticket { border:1px dashed #bda46c; border-radius:4px; padding:3mm; overflow:hidden; break-inside:avoid; page-break-inside:avoid; }
  .ticket-inner { height:100%; border:1px solid #e6d9bd; border-radius:4px; padding:4mm; }
  .head { display:flex; align-items:flex-start; justify-content:space-between; gap:8px; border-bottom:1px solid #eadfca; padding-bottom:5px; margin-bottom:5px; }
  h1 { margin:0; font-size:15px; color:#8b1d1d; } h2 { margin:1px 0 0; font-size:10px; color:#a67a00; font-weight:500; }
  .code { border:1px dashed #b08a19; padding:4px 6px; font-size:13px; font-weight:700; letter-spacing:.5px; white-space:nowrap; }
  table { width:100%; border-collapse:collapse; font-size:9.2px; line-height:1.15; } td { border-bottom:1px solid #f0e6d8; padding:2.8px 0; vertical-align:top; }
  td:first-child { width:34%; color:#9a7a19; font-weight:700; padding-right:4px; } .verify { margin-top:5px; font-size:7.5px; color:#6b5b43; overflow-wrap:anywhere; }
  @media screen { body { background:#f7f0e6; padding:16px; } .sheet { width:210mm; min-height:297mm; margin:0 auto 18px; background:#fff; padding:8mm; box-shadow:0 3px 16px rgba(0,0,0,.12); } }
  @media print { body { background:#fff; } }
</style></head><body>${Array.from({ length: Math.ceil(tickets.length / 4) }, (_, index) => `<main class="sheet">${tickets.slice(index * 4, index * 4 + 4).map(ticketCardHtml).join('')}</main>`).join('')}<script>window.onload=()=>setTimeout(()=>window.print(),350);</script></body></html>`;

export const abrirRecibosParaPdf = (tickets) => {
  const win = window.open('', '_blank', 'width=900,height=760');
  if (!win) return false;
  win.document.open();
  win.document.write(printSheetHtml(tickets));
  win.document.close();
  return true;
};
