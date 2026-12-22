import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Card from '../components/ui/Card';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import { cargarRecuperacionAcademica } from '../services/libretasService';
import { HiAcademicCap, HiExclamationCircle, HiSearch, HiUserGroup } from 'react-icons/hi';

const filtrosIniciales = { id_nivel: '', id_grado: '', id_aula: '' };
const promedio = (valor) => Number(valor || 0).toFixed(2);
const textoBusqueda = (valor) => String(valor || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim();

export default function RecuperacionAcademica() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState(filtrosIniciales);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      setLoading(true);
      try {
        const response = await cargarRecuperacionAcademica(filtros);
        if (activo) setData(response.data.data);
      } catch (error) {
        toast.error(error.response?.data?.error || 'No se pudo cargar la recuperación académica');
      } finally {
        if (activo) setLoading(false);
      }
    };
    cargar();
    return () => { activo = false; };
  }, [filtros]);

  const opciones = data?.opciones || { niveles: [], grados: [], aulas: [] };
  const grados = opciones.grados.filter((grado) => !filtros.id_nivel || String(grado.id_nivel) === filtros.id_nivel);
  const aulas = opciones.aulas.filter((aula) => (!filtros.id_nivel || String(aula.id_nivel) === filtros.id_nivel) && (!filtros.id_grado || String(aula.id_grado) === filtros.id_grado));
  const registros = (data?.registros || []).filter((registro) => {
    const termino = textoBusqueda(busqueda);
    return !termino || textoBusqueda(registro.alumno).includes(termino) || textoBusqueda(registro.codigo_alumno).includes(termino);
  });

  if (loading && !data) return <LoadingSpinner />;

  return <div className="animate-fade-in">
    <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h1 className="page-title">Recuperación académica</h1>
        <p className="text-sm text-primary-800/60">Relación de cursos con promedio anual menor a 11 para organizar la recuperación.</p>
      </div>
      <div className="rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-primary-800">
        <b>Año escolar:</b> {data?.anio?.anio || '—'}
        <span className="block text-xs text-primary-700/70">El promedio se divide siempre entre 4; las notas faltantes se muestran para regularizarlas.</span>
      </div>
    </div>

    <Card>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm font-semibold text-primary-800">Buscar alumno
          <span className="relative mt-1 block"><HiSearch className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gold-600" /><input value={busqueda} onChange={(event) => setBusqueda(event.target.value)} className="input-field pl-10" placeholder="Nombre o código, ej. H053" /></span>
          <span className="mt-1 block text-xs font-normal text-primary-700/60">No distingue tildes ni mayúsculas.</span>
        </label>
        <label className="text-sm font-semibold text-primary-800">Nivel
          <select value={filtros.id_nivel} onChange={(event) => setFiltros({ id_nivel: event.target.value, id_grado: '', id_aula: '' })} className="input-field mt-1"><option value="">Todo el colegio</option>{opciones.niveles.map((nivel) => <option key={nivel.id} value={nivel.id}>{nivel.nombre}</option>)}</select>
        </label>
        <label className="text-sm font-semibold text-primary-800">Grado
          <select value={filtros.id_grado} onChange={(event) => setFiltros((prev) => ({ ...prev, id_grado: event.target.value, id_aula: '' }))} className="input-field mt-1"><option value="">Todos los grados</option>{grados.map((grado) => <option key={grado.id} value={grado.id}>{grado.nombre}</option>)}</select>
        </label>
        <label className="text-sm font-semibold text-primary-800">Aula / sección
          <select value={filtros.id_aula} onChange={(event) => setFiltros((prev) => ({ ...prev, id_aula: event.target.value }))} className="input-field mt-1"><option value="">Todas las aulas</option>{aulas.map((aula) => <option key={aula.id} value={aula.id}>{aula.nombre}</option>)}</select>
        </label>
      </div>
    </Card>

    <div className="my-6 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"><p className="text-sm font-semibold">Alumnos que requieren recuperación</p><p className="mt-1 font-display text-2xl font-bold">{data?.resumen?.alumnos || 0}</p><p className="text-xs opacity-80">Al menos un curso con promedio anual menor a 11</p></div>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900"><p className="text-sm font-semibold">Cursos por recuperar</p><p className="mt-1 font-display text-2xl font-bold">{data?.resumen?.cursos || 0}</p><p className="text-xs opacity-80">Casos ordenados por nivel, grado y alumno</p></div>
    </div>

    <Card title={`Casos de recuperación · ${registros.length}${busqueda ? ` de ${data?.resumen?.cursos || 0}` : ''}`} actions={<HiAcademicCap className="h-5 w-5 text-gold-600" />}>
      <div className="mb-4 flex gap-2 rounded-lg border border-cream-200 bg-cream-50 px-3 py-2 text-sm text-primary-800/70"><HiExclamationCircle className="mt-0.5 h-5 w-5 flex-none text-gold-600" />Un alumno puede aparecer más de una vez si debe recuperar más de un curso. El promedio se calcula entre 4; una nota pendiente equivale a 0 hasta que sea registrada. Este módulo es solo informativo y no modifica ninguna nota.</div>
      <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-cream-50 text-left text-xs uppercase text-gold-700"><tr><th className="px-3 py-3">Alumno</th><th className="px-3 py-3">Aula</th><th className="px-3 py-3">Área</th><th className="px-3 py-3">Curso</th><th className="px-3 py-3 text-center">Promedio anual</th><th className="px-3 py-3 text-center">Bimestres</th><th className="px-3 py-3">Notas pendientes</th></tr></thead><tbody className="divide-y divide-cream-200">{registros.map((registro) => <tr key={`${registro.id_alumno}-${registro.curso}`} className="hover:bg-cream-50/50"><td className="px-3 py-3"><p className="font-semibold text-primary-800">{registro.alumno}</p><p className="text-xs text-primary-700/65">{registro.codigo_alumno || 'Sin código'}</p></td><td className="px-3 py-3 text-primary-800/75">{registro.nivel}<span className="block text-xs">{registro.grado} · {registro.seccion}</span></td><td className="px-3 py-3 text-primary-800/75">{registro.area}</td><td className="px-3 py-3 font-semibold text-primary-800">{registro.curso}</td><td className="px-3 py-3 text-center"><span className="inline-flex rounded-full border border-red-200 bg-red-50 px-2.5 py-1 font-display text-base font-bold text-red-800">{promedio(registro.promedio_anual)}</span></td><td className="px-3 py-3 text-center text-primary-800/75">{registro.periodos_registrados}/4</td><td className="px-3 py-3 text-xs text-primary-800/75">{registro.periodos_faltantes?.length ? <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-900">Faltan: {registro.periodos_faltantes.join(', ')}</span> : <span className="text-emerald-700">Completo</span>}</td></tr>)}</tbody></table></div>
      {!registros.length && <div className="py-12 text-center text-primary-700/60"><HiUserGroup className="mx-auto mb-2 h-8 w-8 text-gold-500" />{busqueda ? 'No se encontró ningún alumno con ese nombre o código.' : 'No hay cursos con promedio anual menor a 11 para los filtros seleccionados.'}</div>}
    </Card>
  </div>;
}
