import { Fragment, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { reportePuntualidadPagos } from '../services/pensionesService';
import { HiChartBar, HiChevronDown, HiClock, HiExclamationCircle, HiShieldCheck, HiUserGroup } from 'react-icons/hi';

const money = (value) => `S/. ${Number(value || 0).toFixed(2)}`;
const percent = (value) => value === null || value === undefined ? '—' : `${value}%`;
const date = (value) => value ? new Date(`${value}T00:00:00Z`).toLocaleDateString('es-PE', { timeZone: 'America/Lima' }) : 'Pendiente';

const grupos = {
  EXCELENTE: { label: 'Excelente', description: '90–100% a tiempo', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  REGULAR: { label: 'Regular', description: '60–89% a tiempo', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  SEGUIMIENTO: { label: 'Requiere seguimiento', description: 'Menos de 60% a tiempo', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  RIESGO_ALTO: { label: 'Riesgo alto', description: 'Deuda vencida acumulada', className: 'bg-red-100 text-red-800 border-red-200' },
  SIN_DATOS: { label: 'Sin evaluación', description: 'Aún sin cuotas vencidas', className: 'bg-cream-100 text-primary-700 border-cream-200' },
};

const filtrosIniciales = { id_nivel: '', id_grado: '', id_aula: '' };

const PuntualidadPagos = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [abierto, setAbierto] = useState(null);

  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      setLoading(true);
      try {
        const response = await reportePuntualidadPagos(filtros);
        if (activo) setData(response.data.data);
      } catch (error) {
        toast.error(error.response?.data?.error || 'No se pudo cargar la puntualidad de pagos');
      } finally {
        if (activo) setLoading(false);
      }
    };
    cargar();
    return () => { activo = false; };
  }, [filtros]);

  const cambiarNivel = (id_nivel) => setFiltros({ id_nivel, id_grado: '', id_aula: '' });
  const cambiarGrado = (id_grado) => setFiltros((prev) => ({ ...prev, id_grado, id_aula: '' }));
  const opciones = data?.opciones || { niveles: [], grados: [], aulas: [] };
  const grados = opciones.grados.filter((grado) => !filtros.id_nivel || String(grado.id_nivel) === filtros.id_nivel);
  const aulas = opciones.aulas.filter((aula) => (!filtros.id_nivel || String(aula.id_nivel) === filtros.id_nivel) && (!filtros.id_grado || String(aula.id_grado) === filtros.id_grado));
  const registros = data?.registros || [];
  const resumen = data?.resumen || {};

  if (loading && !data) return <LoadingSpinner />;

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="page-title">Puntualidad de pagos</h1>
          <p className="text-sm text-primary-800/60">Ranking interno de familias, de mejor a peor cumplimiento en las cuotas mensuales vencidas.</p>
        </div>
        <div className="rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-primary-800">
          <b>Día de vencimiento aplicado:</b> {data?.dia_vencimiento || '—'} de cada mes
          <span className="block text-xs text-primary-700/70">Corte: {date(data?.fecha_corte)}</span>
        </div>
      </div>

      <Card>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="text-sm font-semibold text-primary-800">Nivel
            <select value={filtros.id_nivel} onChange={(event) => cambiarNivel(event.target.value)} className="input-field mt-1"><option value="">Todo el colegio</option>{opciones.niveles.map((nivel) => <option key={nivel.id} value={nivel.id}>{nivel.nombre}</option>)}</select>
          </label>
          <label className="text-sm font-semibold text-primary-800">Grado
            <select value={filtros.id_grado} onChange={(event) => cambiarGrado(event.target.value)} className="input-field mt-1"><option value="">Todos los grados</option>{grados.map((grado) => <option key={grado.id} value={grado.id}>{grado.nombre}</option>)}</select>
          </label>
          <label className="text-sm font-semibold text-primary-800">Aula / sección
            <select value={filtros.id_aula} onChange={(event) => setFiltros((prev) => ({ ...prev, id_aula: event.target.value }))} className="input-field mt-1"><option value="">Todas las aulas</option>{aulas.map((aula) => <option key={aula.id} value={aula.id}>{aula.nombre}</option>)}</select>
          </label>
        </div>
      </Card>

      <div className="my-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {Object.entries(grupos).map(([codigo, grupo]) => <div key={codigo} className={`rounded-xl border p-4 ${grupo.className}`}><p className="text-sm font-semibold">{grupo.label}</p><p className="mt-1 font-display text-2xl font-bold">{resumen[codigo] || 0}</p><p className="text-xs opacity-80">{grupo.description}</p></div>)}
      </div>

      <Card title={`Ranking de puntualidad · ${resumen.total_familias || 0} familias`} actions={<HiChartBar className="h-5 w-5 text-gold-600" />}>
        <p className="mb-4 text-sm text-primary-800/60">Matrícula, materiales y otros conceptos sin vencimiento mensual no alteran este índice.</p>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-cream-50 text-left text-xs uppercase text-gold-700"><tr><th className="px-3 py-3">Familia / alumno</th><th className="px-3 py-3">Aula</th><th className="px-3 py-3 text-center">Puntualidad</th><th className="px-3 py-3 text-center">A tiempo</th><th className="px-3 py-3 text-right">Saldo vencido</th><th className="px-3 py-3">Grupo</th><th className="px-3 py-3" /></tr></thead>
            <tbody className="divide-y divide-cream-200">
              {registros.map((registro) => {
                const grupo = grupos[registro.grupo] || grupos.SIN_DATOS;
                const expandido = abierto === registro.id_alumno;
                return <Fragment key={registro.id_alumno}>
                  <tr key={registro.id_alumno} className={registro.grupo === 'RIESGO_ALTO' ? 'bg-red-50/35' : 'hover:bg-cream-50/50'}>
                    <td className="px-3 py-3"><p className="font-semibold text-primary-800">{registro.alumno}</p><p className="text-xs text-primary-700/65">{registro.apoderado} · {registro.codigo_alumno || 'Sin código'}</p></td>
                    <td className="px-3 py-3 text-primary-800/75">{registro.nivel}<span className="block text-xs">{registro.aula}</span></td>
                    <td className="px-3 py-3 text-center font-display text-lg font-bold text-primary-800">{percent(registro.puntualidad)}</td>
                    <td className="px-3 py-3 text-center">{registro.pagos_a_tiempo}/{registro.conceptos_evaluados}</td>
                    <td className="px-3 py-3 text-right font-semibold text-red-700">{registro.saldo_vencido ? money(registro.saldo_vencido) : '—'}</td>
                    <td className="px-3 py-3"><span className={`inline-flex rounded-full border px-2 py-1 text-xs font-bold ${grupo.className}`}>{registro.grupo === 'RIESGO_ALTO' && <HiExclamationCircle className="mr-1 h-4 w-4" />}{grupo.label}</span></td>
                    <td className="px-3 py-3 text-right"><button type="button" onClick={() => setAbierto(expandido ? null : registro.id_alumno)} className="inline-flex items-center gap-1 rounded-lg border border-cream-300 px-2.5 py-1.5 font-semibold text-primary-700 hover:bg-cream-50" aria-expanded={expandido}><HiChevronDown className={`h-4 w-4 transition-transform ${expandido ? 'rotate-180' : ''}`} />Detalle</button></td>
                  </tr>
                  {expandido && <tr key={`${registro.id_alumno}-detalle`} className="bg-cream-50/70"><td colSpan="7" className="p-4"><div className="mb-3 flex flex-wrap gap-4 text-sm text-primary-800"><span><HiUserGroup className="mr-1 inline text-gold-600" />Promedio: {registro.promedio_dias === null ? 'Sin pagos completos' : registro.promedio_dias <= 0 ? `${Math.abs(registro.promedio_dias)} día(s) antes o a tiempo` : `${registro.promedio_dias} día(s) tarde`}</span>{registro.conceptos_vencidos > 0 && <span className="font-semibold text-red-700"><HiShieldCheck className="mr-1 inline" />{registro.conceptos_vencidos} concepto(s) vencido(s)</span>}</div><div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{registro.detalle.map((concepto) => <div key={concepto.clave} className="rounded-lg border border-cream-200 bg-white p-3"><p className="font-semibold text-primary-800">{concepto.concepto}</p><p className="text-xs text-primary-700/65">Vence: {date(concepto.vencimiento)}</p><p className={`mt-1 text-sm font-bold ${concepto.puntual ? 'text-emerald-700' : concepto.saldo ? 'text-red-700' : 'text-amber-700'}`}>{concepto.puntual ? 'Pagado a tiempo' : concepto.saldo ? `Pendiente: ${money(concepto.saldo)}` : `Pagado ${concepto.dias_diferencia || 0} día(s) tarde`}</p></div>)}</div></td></tr>}
                </Fragment>;
              })}
            </tbody>
          </table>
        </div>
        {!registros.length && <div className="py-12 text-center text-primary-700/60"><HiClock className="mx-auto mb-2 h-8 w-8 text-gold-500" />No hay familias para los filtros seleccionados.</div>}
      </Card>
    </div>
  );
};

export default PuntualidadPagos;
