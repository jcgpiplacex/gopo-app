import { useState } from 'react'
import Layout from '../../../shared/components/Layout'
import OrdenesCompraTable from '../components/OrdenesCompraTable'
import OrdenCompraForm from '../components/OrdenesCompraForm'
import { useOrdenesCompra, useCrearOrdenCompra, useActualizarOrdenCompra, useEliminarOrdenCompra } from '../hooks/useOrdenesCompra'
import { useProveedores } from '../hooks/useProveedores'
import { useProyectos } from '../../proyectos/hooks/useProyectos'
import type { OrdenCompra } from '../types'

export default function OrdenesCompraPage() {
  const [showForm, setShowForm] = useState(false)
  const [editingOrdenCompra, setEditingOrdenCompra] = useState<OrdenCompra | undefined>()

  const { data: ordenesCompra, isLoading, error } = useOrdenesCompra()
  const { data: proveedores } = useProveedores()
  const { data: proyectos } = useProyectos()
  const crearMutation = useCrearOrdenCompra()
  const actualizarMutation = useActualizarOrdenCompra()
  const eliminarMutation = useEliminarOrdenCompra()

  const handleOpenForm = (ordenCompra?: OrdenCompra) => {
    setEditingOrdenCompra(ordenCompra)
    setShowForm(true)
  }

  const handleCloseForm = () => {
    setShowForm(false)
    setEditingOrdenCompra(undefined)
  }

  const handleSubmit = async (data: any) => {
    try {
      if (editingOrdenCompra) {
        await actualizarMutation.mutateAsync({ ...data, id: editingOrdenCompra.id })
      } else {
        await crearMutation.mutateAsync(data)
      }
      handleCloseForm()
    } catch (err) {
      console.error('Error:', err)
      alert('Hubo un error. Intenta de nuevo.')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await eliminarMutation.mutateAsync(id)
    } catch (err) {
      console.error('Error:', err)
      alert('No se pudo eliminar la orden de compra')
    }
  }

  const contarPorEstado = (estado: string) =>
    ordenesCompra?.filter((oc: any) => (oc.estado as string) === estado).length || 0

  // Estados correctos según la base de datos
  const estadosDisponibles = ['emitida', 'enviada', 'recibida_parcial', 'recibida', 'anulada']

  return (
    <Layout title="Órdenes de Compra">
      <div className="p-6">
        {/* KPIs */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-600 font-medium mb-1">Total órdenes</div>
            <div className="text-2xl font-bold text-slate-900">{ordenesCompra?.length || 0}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-600 font-medium mb-1">Emitidas</div>
            <div className="text-2xl font-bold text-blue-600">{contarPorEstado('emitida')}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-600 font-medium mb-1">Enviadas</div>
            <div className="text-2xl font-bold text-yellow-600">{contarPorEstado('enviada')}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-600 font-medium mb-1">Recibidas</div>
            <div className="text-2xl font-bold text-green-600">{contarPorEstado('recibida')}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-600 font-medium mb-1">Monto Total</div>
            <div className="text-2xl font-bold text-slate-900">
              ${(ordenesCompra?.reduce((sum: number, oc: any) => sum + (oc.monto_total_clp || 0), 0) || 0).toLocaleString('es-CL')}
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => handleOpenForm()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
          >
            <i className="ti ti-plus text-base" />
            Nueva orden de compra
          </button>
          <input
            type="text"
            placeholder="Buscar por número o proveedor..."
            className="flex-1 max-w-sm px-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Tabla */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {error ? (
            <div className="p-6 text-center text-red-600">
              <p>Error al cargar órdenes de compra: {error.message}</p>
            </div>
          ) : (
            <OrdenesCompraTable
              ordenesCompra={ordenesCompra || []}
              proveedores={proveedores || []}
              proyectos={proyectos || []}
              isLoading={isLoading}
              onEdit={handleOpenForm}
              onDelete={handleDelete}
            />
          )}
        </div>

        {/* Modal con formulario */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 my-8 max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 border-b border-slate-200 px-6 py-4 bg-white">
                <h2 className="text-lg font-semibold text-slate-900">
                  {editingOrdenCompra ? 'Editar orden de compra' : 'Nueva orden de compra'}
                </h2>
              </div>
              <div className="p-6">
                <OrdenCompraForm
                  ordenCompra={editingOrdenCompra}
                  onSubmit={handleSubmit}
                  onClose={handleCloseForm}
                  isLoading={crearMutation.isPending || actualizarMutation.isPending}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}