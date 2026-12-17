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

const fechaCorta = (value) => {
  const fecha = new Date(value);
  return Number.isNaN(fecha.getTime()) ? String(value || '-') : fecha.toLocaleDateString('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric', timeZone: 'America/Lima',
  });
};

export const resumenPagosHtml = ({ alumno, movimientos }) => {
  const total = movimientos.reduce((suma, movimiento) => suma + Number(movimiento.monto || 0), 0);
  const filas = movimientos.map((movimiento) => `<tr>
    <td>${escapeHtml(movimiento.recibo)}</td>
    <td>${escapeHtml(fechaCorta(movimiento.fecha))}</td>
    <td>${escapeHtml(movimiento.concepto)}</td>
    <td class="monto">${escapeHtml(formatMonto(movimiento.monto))}</td>
    <td><span class="pagado">Pagado</span></td>
  </tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8" /><title>Resumen de pagos</title><style>
    @page { size:A4 portrait; margin:14mm; } *{box-sizing:border-box} body{margin:0;color:#311b1b;font:12px Arial,sans-serif;background:#fff}.header{border-bottom:2px solid #b88614;padding-bottom:12px;display:flex;justify-content:space-between;gap:20px}.colegio{font:700 22px Georgia,serif;color:#8b1d1d}.subtitulo{margin-top:3px;color:#a87909;font-size:11px}.fecha{font-size:11px;text-align:right}.titulo{margin:20px 0 14px;text-align:center;font:700 24px Georgia,serif;color:#8b1d1d}.datos{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;border:1px solid #dec78e;border-radius:8px;background:#fffaf1;padding:13px;margin-bottom:16px}.dato b{color:#8b1d1d}.dato{line-height:1.5}table{width:100%;border-collapse:collapse}th{background:#8b1d1d;color:#fff;padding:10px 8px;text-align:left;font-size:11px}td{padding:10px 8px;border-bottom:1px solid #e8dccb;vertical-align:top}.monto{text-align:right;font-weight:700;white-space:nowrap}.pagado{display:inline-block;padding:3px 7px;border-radius:12px;background:#d9f5df;color:#176434;font-size:10px;font-weight:700}.total{margin:20px 0 0 auto;width:240px;display:flex;justify-content:space-between;align-items:center;border:2px solid #bf8c18;border-radius:7px;padding:11px 13px;font-size:16px;font-weight:700}.total span:last-child{color:#8b1d1d;font-size:20px}.pie{margin-top:28px;border-top:1px solid #dec78e;padding-top:9px;color:#67594b;font-size:10px}@media screen{body{background:#f7f0e6;padding:18px}main{width:210mm;min-height:297mm;margin:auto;padding:14mm;background:white;box-shadow:0 3px 16px #0002}}@media print{main{padding:0}}
  </style></head><body><main><header class="header"><div><div class="colegio">Colegio Harvard</div><div class="subtitulo">Sistema de Gestión Escolar</div></div><div class="fecha"><b>Generado:</b> ${escapeHtml(fechaCorta(new Date()))}</div></header><h1 class="titulo">Resumen de pagos del alumno</h1><section class="datos"><div class="dato"><b>Alumno:</b> ${escapeHtml(alumno.nombre_completo)}<br/><b>Código:</b> ${escapeHtml(alumno.codigo_alumno || '-')}</div><div class="dato"><b>Aula:</b> ${escapeHtml(alumno.aula || '-')}<br/><b>DNI:</b> ${escapeHtml(alumno.dni || '-')}</div></section><table><thead><tr><th>N.º de recibo</th><th>Fecha</th><th>Concepto / detalle</th><th class="monto">Monto pagado</th><th>Estado</th></tr></thead><tbody>${filas}</tbody></table><div class="total"><span>Total pagado</span><span>${escapeHtml(formatMonto(total))}</span></div><footer class="pie">Este documento resume todos los pagos registrados para el alumno, incluidos pensiones, matrícula, materiales, ventas de inventario y otros conceptos. Cada operación puede validarse con su número de recibo.</footer></main><script>window.onload=()=>setTimeout(()=>window.print(),350);</script></body></html>`;
};

export const abrirResumenPagosParaPdf = (datos) => {
  const win = window.open('', '_blank', 'width=900,height=760');
  if (!win) return false;
  win.document.open();
  win.document.write(resumenPagosHtml(datos));
  win.document.close();
  return true;
};

export const comprobanteConjuntoHtml = ({ alumno, tickets }) => {
  const total = tickets.reduce((suma, ticket) => suma + Number(ticket.monto || ticket.ticket?.pension?.monto_pagado_en_ticket || 0), 0);
  const filas = tickets.map((ticket) => `<tr><td>${escapeHtml(ticket.codigo || ticket.ticket?.codigo)}</td><td>${escapeHtml(fechaCorta(ticket.fecha_pago || ticket.ticket?.fecha_pago))}</td><td>${escapeHtml(ticket.concepto || ticket.ticket?.pension?.concepto || 'Pago de pensión')}</td><td class="monto">${escapeHtml(formatMonto(ticket.monto || ticket.ticket?.pension?.monto_pagado_en_ticket))}</td></tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8" /><title>Comprobante consolidado de pago</title><style>@page{size:A4 portrait;margin:14mm}*{box-sizing:border-box}body{margin:0;color:#311b1b;font:12px Arial,sans-serif;background:#fff}.header{border-bottom:2px solid #b88614;padding-bottom:12px;display:flex;justify-content:space-between;gap:20px}.colegio{font:700 22px Georgia,serif;color:#8b1d1d}.subtitulo{margin-top:3px;color:#a87909;font-size:11px}.fecha{font-size:11px;text-align:right}.titulo{margin:20px 0 14px;text-align:center;font:700 24px Georgia,serif;color:#8b1d1d}.datos{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;border:1px solid #dec78e;border-radius:8px;background:#fffaf1;padding:13px;margin-bottom:16px}.dato b{color:#8b1d1d}.dato{line-height:1.5}table{width:100%;border-collapse:collapse}th{background:#8b1d1d;color:#fff;padding:10px 8px;text-align:left;font-size:11px}td{padding:10px 8px;border-bottom:1px solid #e8dccb;vertical-align:top}.monto{text-align:right;font-weight:700;white-space:nowrap}.total{margin:20px 0 0 auto;width:250px;display:flex;justify-content:space-between;align-items:center;border:2px solid #bf8c18;border-radius:7px;padding:11px 13px;font-size:16px;font-weight:700}.total span:last-child{color:#8b1d1d;font-size:20px}.pie{margin-top:28px;border-top:1px solid #dec78e;padding-top:9px;color:#67594b;font-size:10px}@media screen{body{background:#f7f0e6;padding:18px}main{width:210mm;min-height:297mm;margin:auto;padding:14mm;background:white;box-shadow:0 3px 16px #0002}}@media print{main{padding:0}}</style></head><body><main><header class="header"><div><div class="colegio">Colegio Harvard</div><div class="subtitulo">Sistema de Gestión Escolar</div></div><div class="fecha"><b>Generado:</b> ${escapeHtml(fechaCorta(new Date()))}</div></header><h1 class="titulo">Comprobante consolidado de pago</h1><section class="datos"><div class="dato"><b>Alumno:</b> ${escapeHtml(alumno.nombre_completo)}<br/><b>Código:</b> ${escapeHtml(alumno.codigo_alumno || '-')}</div><div class="dato"><b>Aula:</b> ${escapeHtml(alumno.aula || '-')}<br/><b>DNI:</b> ${escapeHtml(alumno.dni || '-')}</div></section><table><thead><tr><th>Ticket</th><th>Fecha</th><th>Concepto</th><th class="monto">Monto pagado</th></tr></thead><tbody>${filas}</tbody></table><div class="total"><span>Total recibido</span><span>${escapeHtml(formatMonto(total))}</span></div><footer class="pie">Este comprobante reúne ${tickets.length} pago(s) registrados en la misma entrega. Los tickets indicados se conservan individualmente y son la evidencia verificable de cada concepto.</footer></main><script>window.onload=()=>setTimeout(()=>window.print(),350);</script></body></html>`;
};

export const abrirComprobanteConjuntoParaPdf = (datos) => {
  const win = window.open('', '_blank', 'width=900,height=760');
  if (!win) return false;
  win.document.open();
  win.document.write(comprobanteConjuntoHtml(datos));
  win.document.close();
  return true;
};
