import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { listarTicketsPension } from '../services/pensionesService';
import { listarNiveles, listarGrados, listarAulas } from '../services/configEscolarService';
import { abrirComprobanteConjuntoParaPdf, abrirRecibosParaPdf } from '../utils/recibosPensionPrint';
import { HiPrinter, HiSearch, HiCheck, HiX, HiChatAlt2 } from 'react-icons/hi';
import { normalizarTelefonoWhatsAppPeru } from '../utils/phone';

const today = () => new Date().toISOString().split('T')[0];
const formatMonto = (n) => `S/. ${Number(n || 0).toFixed(2)}`;

const ImprimirRecibos = () => {
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(true);
  const [comprobanteConjunto, setComprobanteConjunto] = useState(null);
  const [niveles, setNiveles] = useState([]);
  const [grados, setGrados] = useState([]);
  const [aulas, setAulas] = useState([]);
  const [filtros, setFiltros] = useState({
    fecha_desde: today(),
    fecha_hasta: today(),
    buscar: '',
    id_nivel: '',
    id_grado: '',
    id_aula: '',
  });

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const [nivelesR, gradosR, aulasR] = await Promise.all([listarNiveles(), listarGrados(), listarAulas()]);
        setNiveles(nivelesR.data.data || []);
        setGrados(gradosR.data.data || []);
        setAulas(aulasR.data.data || []);
      } catch {
        // No bloquear la vista si un filtro falla.
      }
    };
    loadFilters();
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filtros).forEach(([key, value]) => {
        if (value) params[key] = value;
      });
      const { data } = await listarTicketsPension(params);
      setTickets(data.data || []);
      setSelected({});
    } catch {
      toast.error('Error al cargar recibos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTickets(); }, []);

  const gradosFiltrados = useMemo(() => {
    if (!filtros.id_nivel) return grados;
    return grados.filter(g => g.nivel?.id === parseInt(filtros.id_nivel) || g.id_nivel === parseInt(filtros.id_nivel));
  }, [grados, filtros.id_nivel]);

  const aulasFiltradas = useMemo(() => {
    let filtered = aulas;
    if (filtros.id_nivel) filtered = filtered.filter(a => a.grado?.nivel?.id === parseInt(filtros.id_nivel));
    if (filtros.id_grado) filtered = filtered.filter(a => a.grado?.id === parseInt(filtros.id_grado) || a.id_grado === parseInt(filtros.id_grado));
    return filtered;
  }, [aulas, filtros.id_nivel, filtros.id_grado]);

  const seleccionados = useMemo(() => tickets.filter(t => selected[t.id_pago]), [tickets, selected]);
  const allSelected = tickets.length > 0 && tickets.every(t => selected[t.id_pago]);

  const toggleAll = () => {
    if (allSelected) {
      setSelected({});
      return;
    }
    const next = {};
    tickets.forEach(t => { next[t.id_pago] = true; });
    setSelected(next);
  };

  const imprimir = () => {
    if (seleccionados.length === 0) {
      toast.error('Seleccione al menos un recibo');
      return;
    }
    if (!abrirRecibosParaPdf(seleccionados.map(t => t.ticket))) {
      toast.error('Permita ventanas emergentes para imprimir recibos');
      return;
    }
  };

  const prepararComprobanteConjunto = () => {
    if (seleccionados.length < 2) return toast.error('Seleccione al menos dos pagos para generar un comprobante conjunto');
    const alumnoId = seleccionados[0]?.alumno?.id;
    if (!alumnoId || seleccionados.some(ticket => ticket.alumno?.id !== alumnoId)) {
      return toast.error('Seleccione pagos de un solo alumno para generar el comprobante conjunto');
    }
    setComprobanteConjunto(seleccionados);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="page-title">Imprimir Recibos</h1>
          <p className="text-sm text-primary-800/60">Seleccione recibos y genere hojas A4 con 4 recibos por página.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={prepararComprobanteConjunto} disabled={seleccionados.length < 2} className="inline-flex items-center justify-center gap-2 rounded-lg border border-gold-400 bg-gold-50 px-4 py-2.5 text-sm font-semibold text-gold-800 shadow-sm hover:bg-gold-100 disabled:cursor-not-allowed disabled:opacity-45">
            <HiCheck className="h-5 w-5" /> Comprobante conjunto ({seleccionados.length})
          </button>
          <button onClick={imprimir} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-700">
            <HiPrinter className="h-5 w-5" /> Imprimir seleccionados ({seleccionados.length})
          </button>
        </div>
      </div>

      <Card className="mb-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-6 lg:items-end">
          <div>
            <label className="mb-1 block text-xs font-medium text-gold-600">Desde</label>
            <input type="date" value={filtros.fecha_desde} onChange={(e) => setFiltros({ ...filtros, fecha_desde: e.target.value })} className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gold-600">Hasta</label>
            <input type="date" value={filtros.fecha_hasta} onChange={(e) => setFiltros({ ...filtros, fecha_hasta: e.target.value })} className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gold-600">Nivel</label>
            <select value={filtros.id_nivel} onChange={(e) => setFiltros({ ...filtros, id_nivel: e.target.value, id_grado: '', id_aula: '' })} className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm outline-none">
              <option value="">Todos</option>
              {niveles.map(n => <option key={n.id} value={n.id}>{n.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gold-600">Grado</label>
            <select value={filtros.id_grado} onChange={(e) => setFiltros({ ...filtros, id_grado: e.target.value, id_aula: '' })} className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm outline-none">
              <option value="">Todos</option>
              {gradosFiltrados.map(g => <option key={g.id} value={g.id}>{g.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gold-600">Aula</label>
            <select value={filtros.id_aula} onChange={(e) => setFiltros({ ...filtros, id_aula: e.target.value })} className="w-full rounded-lg border border-cream-300 bg-white px-3 py-2 text-sm outline-none">
              <option value="">Todas</option>
              {aulasFiltradas.map(a => <option key={a.id} value={a.id}>{a.grado?.nombre} {a.seccion}</option>)}
            </select>
          </div>
          <button onClick={fetchTickets} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700">
            Filtrar
          </button>
        </div>
        <div className="mt-3">
          <label className="mb-1 block text-xs font-medium text-gold-600">Buscar</label>
          <div className="relative max-w-xl">
            <HiSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream-400" />
            <input value={filtros.buscar} onChange={(e) => setFiltros({ ...filtros, buscar: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && fetchTickets()} placeholder="Alumno, DNI, código de alumno o ticket..." className="w-full rounded-lg border border-cream-300 bg-white py-2 pl-9 pr-3 text-sm outline-none" />
          </div>
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex flex-col gap-2 border-b border-cream-200 pb-3 md:flex-row md:items-center md:justify-between">
          <div className="text-sm text-primary-800/70">{tickets.length} recibo(s) encontrados</div>
          <button onClick={toggleAll} className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 hover:text-primary-800">
            {allSelected ? <HiX className="h-4 w-4" /> : <HiCheck className="h-4 w-4" />}
            {allSelected ? 'Quitar selección' : 'Seleccionar todos'}
          </button>
        </div>
        {tickets.length === 0 ? (
          <p className="py-10 text-center text-primary-800/50">No hay recibos para los filtros seleccionados.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-cream-50">
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase text-gold-600">Sel.</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase text-gold-600">Ticket</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase text-gold-600">Fecha</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase text-gold-600">Alumno</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase text-gold-600">Aula</th>
                  <th className="px-3 py-2 text-left text-xs font-medium uppercase text-gold-600">Concepto</th>
                  <th className="px-3 py-2 text-right text-xs font-medium uppercase text-gold-600">Monto</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(t => (
                  <tr key={t.id_pago} className="border-t border-cream-100 hover:bg-cream-50">
                    <td className="px-3 py-2">
                      <input type="checkbox" checked={!!selected[t.id_pago]} onChange={(e) => setSelected({ ...selected, [t.id_pago]: e.target.checked })} className="h-4 w-4 accent-primary-600" />
                    </td>
                    <td className="px-3 py-2 font-mono text-sm font-semibold text-primary-800">{t.codigo}</td>
                    <td className="px-3 py-2 text-sm text-primary-800/70">{t.fecha_pago}</td>
                    <td className="px-3 py-2">
                      <div className="text-sm font-medium text-primary-800">{t.alumno?.nombre_completo}</div>
                      <div className="text-xs text-gold-600">{t.alumno?.codigo_alumno}</div>
                    </td>
                    <td className="px-3 py-2 text-sm text-primary-800/70">{t.alumno?.aula || '-'}</td>
                    <td className="px-3 py-2 text-sm text-primary-800/70">{t.concepto || '-'}</td>
                    <td className="px-3 py-2 text-right text-sm font-semibold text-primary-800">{formatMonto(t.monto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <ConfirmacionComprobanteConjunto tickets={comprobanteConjunto} onClose={() => setComprobanteConjunto(null)} />
    </div>
  );
};

const ConfirmacionComprobanteConjunto = ({ tickets, onClose }) => {
  if (!tickets?.length) return null;
  const alumno = tickets[0].alumno || {};
  const total = tickets.reduce((suma, ticket) => suma + Number(ticket.monto || 0), 0);
  const telefono = normalizarTelefonoWhatsAppPeru(tickets[0]?.ticket?.apoderado?.celular || '');
  const mensaje = `*COLEGIO HARVARD – COMPROBANTE CONSOLIDADO DE PAGO*\n\nEstimado(a) apoderado(a), confirmamos los pagos registrados a nombre de *${alumno.nombre_completo || 'su menor hijo(a)'}*.\n\n${tickets.map(ticket => `*${ticket.concepto || 'Pago'}:* ${formatMonto(ticket.monto)}\nTicket: ${ticket.codigo}`).join('\n\n')}\n\n*Total recibido:* ${formatMonto(total)}\n\nLos tickets detallados respaldan cada concepto.\n\nGracias por su pago.\n*COLEGIO HARVARD*`;
  const imprimirConjunto = () => {
    if (!abrirComprobanteConjuntoParaPdf({ alumno, tickets })) toast.error('Permita ventanas emergentes para abrir el comprobante');
  };
  const enviarWhatsApp = () => {
    if (!telefono) return toast.error('El apoderado no tiene un celular peruano válido registrado');
    window.location.href = `whatsapp://send?phone=${encodeURIComponent(telefono)}&text=${encodeURIComponent(mensaje)}`;
  };
  return <Modal isOpen={true} onClose={onClose} title="Comprobante conjunto preparado" size="lg"><div className="space-y-4"><div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-lg font-bold text-emerald-800">{alumno.nombre_completo}</p><p className="text-sm text-emerald-700">{tickets.length} pagos incluidos · Total recibido: <b>{formatMonto(total)}</b></p></div><div className="rounded-xl border border-cream-200 bg-cream-50 p-4"><p className="mb-2 text-xs font-semibold uppercase text-gold-700">Mensaje preparado</p><pre className="whitespace-pre-wrap font-sans text-sm text-gray-700">{mensaje}</pre></div><div className="grid gap-2 sm:grid-cols-2"><button type="button" onClick={enviarWhatsApp} className="btn-primary flex items-center justify-center gap-2"><HiChatAlt2 /> Enviar por WhatsApp</button><button type="button" onClick={imprimirConjunto} className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-300 bg-white px-4 py-2.5 font-semibold text-primary-800 hover:bg-primary-50"><HiPrinter /> Imprimir / guardar PDF</button></div><p className="text-xs text-primary-800/55">Los tickets individuales no se modifican: este comprobante solo los reúne para una comunicación más cómoda.</p><div className="flex justify-end"><button type="button" onClick={onClose} className="btn-secondary">Cerrar</button></div></div></Modal>;
};

export default ImprimirRecibos;
