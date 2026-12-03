import { generarOrdenCompraPDF } from '../components/OrdenCompraPDF'
import type { OrdenCompra } from '../types'

interface OrdenesCompraTableProps {
  ordenesCompra: OrdenCompra[]
  proveedores: any[]
  proyectos: any[]
  isLoading: boolean
  onEdit: (ordenCompra: OrdenCompra) => void
  onDelete: (id: string) => void
}

export default function OrdenesCompraTable({
  ordenesCompra,
  proveedores,
  proyectos,
  isLoading,
  onEdit,
  onDelete
}: OrdenesCompraTableProps) {
  const getProveedor = (id: string) => proveedores?.find(p => p.id === id)?.nombre || '-'
  const getProyecto = (id: string) => proyectos?.find(p => p.id === id)?.nombre || '-'

  const handleDescargarPDF = async (oc: OrdenCompra) => {
    const proveedor = proveedores?.find(p => p.id === oc.proveedor_id)
    const proyecto = proyectos?.find(p => p.id === oc.proyecto_id)
    
    await generarOrdenCompraPDF({
      ordenCompra: oc,
      items: oc.items || [],
      proveedor,
      proyecto,
      empresa: {
        nombre: 'DUOTEMPUS SPA',
        giro: 'Diseño y Construcción',
        direccion: 'Av. Apoquindo 6410, Of 605. Las Condes',
        rut: '76.165.883-2',
        sitio_web: 'https://duotempus.com'
      }
    })
  }

  if (isLoading) {
    return <div className="p-6 text-center">Cargando órdenes de compra...</div>
  }

  if (ordenesCompra.length === 0) {
    return <div className="p-6 text-center text-slate-500">No hay órdenes de compra</div>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-300 bg-slate-50">
            <th className="px-6 py-3 text-left font-semibold text-slate-900">Número</th>
            <th className="px-6 py-3 text-left font-semibold text-slate-900">Fecha</th>
            <th className="px-6 py-3 text-left font-semibold text-slate-900">Proveedor</th>
            <th className="px-6 py-3 text-left font-semibold text-slate-900">Proyecto</th>
            <th className="px-6 py-3 text-left font-semibold text-slate-900">Moneda</th>
            <th className="px-6 py-3 text-right font-semibold text-slate-900">Monto Total CLP</th>
            <th className="px-6 py-3 text-right font-semibold text-slate-900">Monto Total UF</th>
            <th className="px-6 py-3 text-left font-semibold text-slate-900">Estado</th>
            <th className="px-6 py-3 text-center font-semibold text-slate-900">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {ordenesCompra.map((oc) => (
            <tr key={oc.id} className="border-b border-slate-200 hover:bg-slate-50">
              <td className="px-6 py-3 font-medium text-slate-900">{oc.numero}</td>
              <td className="px-6 py-3 text-slate-700">
                {new Date(oc.fecha).toLocaleDateString('es-CL')}
              </td>
              <td className="px-6 py-3 text-slate-700">{getProveedor(oc.proveedor_id)}</td>
              <td className="px-6 py-3 text-slate-700">{getProyecto(oc.proyecto_id)}</td>
              <td className="px-6 py-3 text-slate-700">{oc.moneda}</td>
              <td className="px-6 py-3 text-right font-medium text-slate-900">
                ${Math.round(oc.monto_total_clp || 0).toLocaleString('es-CL')}
              </td>
              <td className="px-6 py-3 text-right font-medium text-slate-900">
                {(oc.monto_total_uf || 0).toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF
              </td>
              <td className="px-6 py-3">
<span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
  (oc.estado as string) === 'aprobada' ? 'bg-green-100 text-green-800' :
  (oc.estado as string) === 'rechazada' ? 'bg-red-100 text-red-800' :
  'bg-yellow-100 text-yellow-800'
}`}>
  {(oc.estado as string) === 'pendiente' ? 'Pendiente' :
   (oc.estado as string) === 'aprobada' ? 'Aprobada' :
   'Rechazada'}
</span>
              </td>
              <td className="px-6 py-3 text-center">
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={() => handleDescargarPDF(oc)}
                    className="text-blue-600 hover:text-blue-800 font-medium text-xs"
                    title="Descargar PDF"
                  >
                    <i className="ti ti-download" /> PDF
                  </button>
                  <button
                    onClick={() => onEdit(oc)}
                    className="text-slate-600 hover:text-slate-800 font-medium text-xs"
                    title="Editar"
                  >
                    <i className="ti ti-edit" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('¿Eliminar esta orden de compra?')) {
                        onDelete(oc.id)
                      }
                    }}
                    className="text-red-600 hover:text-red-800 font-medium text-xs"
                    title="Eliminar"
                  >
                    <i className="ti ti-trash" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}