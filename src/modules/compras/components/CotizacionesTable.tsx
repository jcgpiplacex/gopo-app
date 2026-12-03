import { useState } from 'react'
import PDFViewer from './PDFViewer'
import type { Cotizacion } from '../types'

interface CotizacionTableProps {
  cotizaciones: Cotizacion[]
  proveedores: any[]
  proyectos: any[]
  isLoading: boolean
  onEdit: (cotizacion: Cotizacion) => void
  onDelete: (id: string) => void
}

export default function CotizacionTable({
  cotizaciones,
  proveedores,
  proyectos,
  isLoading,
  onEdit,
  onDelete
}: CotizacionTableProps) {
  const [pdfViewerOpen, setPdfViewerOpen] = useState(false)
  const [selectedPdfUrl, setSelectedPdfUrl] = useState<string | null>(null)
  const [selectedFileName, setSelectedFileName] = useState<string>('')

  const getProveedor = (id: string) => proveedores?.find(p => p.id === id)?.nombre || '-'
  const getProyecto = (id: string) => proyectos?.find(p => p.id === id)?.nombre || '-'

  const getEstadoLabel = (estado: string) => {
    const labels: Record<string, string> = {
      'pendiente': 'Pendiente',
      'aprobada': 'Aprobada',
      'rechazada': 'Rechazada'
    }
    return labels[estado] || estado
  }

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'pendiente':
        return 'bg-yellow-100 text-yellow-800'
      case 'aprobada':
        return 'bg-green-100 text-green-800'
      case 'rechazada':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-slate-100 text-slate-800'
    }
  }

  const handleVerCotizacion = (pdfUrl: string, fileName?: string) => {
    setSelectedPdfUrl(pdfUrl)
    setSelectedFileName(fileName || 'Cotización')
    setPdfViewerOpen(true)
  }

  const handleClosePdfViewer = () => {
    setPdfViewerOpen(false)
    setSelectedPdfUrl(null)
    setSelectedFileName('')
  }

  if (isLoading) {
    return <div className="p-6 text-center">Cargando cotizaciones...</div>
  }

  if (cotizaciones.length === 0) {
    return <div className="p-6 text-center text-slate-500">No hay cotizaciones</div>
  }

  return (
    <>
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
              <th className="px-6 py-3 text-center font-semibold text-slate-900">Documento</th>
              <th className="px-6 py-3 text-center font-semibold text-slate-900">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cotizaciones.map((cotizacion) => (
              <tr key={cotizacion.id} className="border-b border-slate-200 hover:bg-slate-50">
                <td className="px-6 py-3 font-medium text-slate-900">{cotizacion.numero}</td>
                <td className="px-6 py-3 text-slate-700">
                  {new Date(cotizacion.fecha).toLocaleDateString('es-CL')}
                </td>
                <td className="px-6 py-3 text-slate-700">{getProveedor(cotizacion.proveedor_id)}</td>
                <td className="px-6 py-3 text-slate-700">{getProyecto(cotizacion.proyecto_id)}</td>
                <td className="px-6 py-3 text-slate-700">{cotizacion.moneda}</td>
                <td className="px-6 py-3 text-right font-medium text-slate-900">
                  ${Math.round((cotizacion as any).monto_total_clp || 0).toLocaleString('es-CL')}
                </td>
                <td className="px-6 py-3 text-right font-medium text-slate-900">
                  {((cotizacion as any).monto_total_uf || 0).toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF
                </td>
                <td className="px-6 py-3">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getEstadoColor((cotizacion.estado as string) || '')}`}>
                    {getEstadoLabel((cotizacion.estado as string) || '')}
                  </span>
                </td>
                <td className="px-6 py-3 text-center">
                  {cotizacion.archivo_url ? (
                    <button
                      onClick={() => {
                        const fileName = cotizacion.archivo_url?.split('/').pop() || 'cotizacion.pdf'
                        handleVerCotizacion(cotizacion.archivo_url || '', fileName)
                      }}
                      className="text-blue-600 hover:text-blue-800 font-medium text-xs inline-flex items-center gap-1"
                      title="Ver cotización"
                    >
                      <i className="ti ti-file-pdf" /> Ver cotización
                    </button>
                  ) : (
                    <span className="text-slate-400 text-xs">Sin documento</span>
                  )}
                </td>
                <td className="px-6 py-3 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      onClick={() => onEdit(cotizacion)}
                      className="text-slate-600 hover:text-slate-800 font-medium text-xs"
                      title="Editar"
                    >
                      <i className="ti ti-edit" /> Editar
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('¿Eliminar esta cotización?')) {
                          onDelete(cotizacion.id)
                        }
                      }}
                      className="text-red-600 hover:text-red-800 font-medium text-xs"
                      title="Eliminar"
                    >
                      <i className="ti ti-trash" /> Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* PDF Viewer Modal */}
      {pdfViewerOpen && selectedPdfUrl && (
        <PDFViewer
          pdfUrl={selectedPdfUrl}
          fileName={selectedFileName}
          onClose={handleClosePdfViewer}
        />
      )}
    </>
  )
}