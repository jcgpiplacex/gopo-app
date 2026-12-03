import { useState } from 'react'

interface PDFViewerProps {
  pdfUrl: string
  fileName?: string
  onClose: () => void
}

export default function PDFViewer({ pdfUrl, fileName = 'Cotización', onClose }: PDFViewerProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const handleIframeLoad = () => {
    setIsLoading(false)
  }

  const handleIframeError = () => {
    setIsLoading(false)
    setError('Error al cargar el PDF')
  }

  // Usar CDN de PDF.js viewer que no requiere CORS
  const pdfViewerUrl = `/pdfjs/web/viewer.html?file=${encodeURIComponent(pdfUrl)}`

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full h-full max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between bg-slate-50 flex-shrink-0">
          <h2 className="text-lg font-semibold text-slate-900 truncate">{fileName}</h2>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700 text-2xl font-light flex-shrink-0 ml-4"
          >
            ×
          </button>
        </div>

        {/* Loading State */}
        {isLoading && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
            <div className="text-center">
              <div className="animate-spin inline-block w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full" />
              <p className="text-slate-600 text-sm mt-2">Cargando PDF...</p>
            </div>
          </div>
        )}

        {/* PDF Viewer usando embed tag con navegador nativo */}
        {!error && (
          <div className="flex-1 overflow-hidden relative bg-slate-100">
            <embed
              src={`${pdfUrl}#toolbar=1&navpanes=0&scrollbar=1`}
              type="application/pdf"
              className="w-full h-full"
              onLoad={handleIframeLoad}
              onError={handleIframeError}
            />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="flex-1 flex items-center justify-center bg-slate-100 p-4">
            <div className="text-center">
              <div className="text-red-600 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <p className="text-slate-900 font-medium mb-2">Error al cargar el PDF</p>
              <p className="text-slate-600 text-sm mb-4">No se pudo mostrar el PDF en el visor</p>
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M12 2a1 1 0 011 1v6h6a1 1 0 110 2h-6v6a1 1 0 11-2 0v-6H5a1 1 0 110-2h6V3a1 1 0 011-1z" />
                </svg>
                Descargar PDF
              </a>
            </div>
          </div>
        )}


        {/* Footer con opciones */}
        <div className="border-t border-slate-200 px-6 py-4 bg-slate-50 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 text-slate-900 rounded hover:bg-slate-300 text-sm font-medium"
          >
            Cerrar
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.open(pdfUrl, '_blank')}
              className="px-4 py-2 bg-slate-100 text-slate-700 rounded hover:bg-slate-200 text-sm font-medium inline-flex items-center gap-2"
              title="Abrir en nueva pestaña"
            >
              <i className="ti ti-external-link" /> Abrir en otra pestaña
            </button>
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium inline-flex items-center gap-2"
            >
              <i className="ti ti-download" /> Descargar PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}