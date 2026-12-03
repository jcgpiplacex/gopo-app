import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { CotizacionFormData } from '../types'
import { useProveedores } from '../hooks/useProveedores'
import { useProyectos } from '../../proyectos/hooks/useProyectos'
import { useProductos } from '../hooks/useProductos'
import { useCrearProducto } from '../hooks/useProductos'
import { useRef } from 'react'
import { useUFValue } from '../hooks/useUFValue'

const schema = z.object({
  numero: z.string().min(1, 'El número es obligatorio'),
  proveedor_id: z.string().min(1, 'El proveedor es obligatorio'),
  proyecto_id: z.string().min(1, 'El proyecto es obligatorio'),
  fecha: z.string().min(1, 'La fecha es obligatoria'),
  moneda: z.enum(['CLP', 'UF']).default('CLP'),
  monto_neto_clp: z.coerce.number().nonnegative().optional(),
  monto_neto_uf: z.coerce.number().nonnegative().optional(),
  iva_clp: z.coerce.number().nonnegative().optional(),
  iva_uf: z.coerce.number().nonnegative().optional(),
  monto_total_clp: z.coerce.number().nonnegative().optional(),
  monto_total_uf: z.coerce.number().nonnegative().optional(),
  estado: z.enum(['pendiente', 'aprobada', 'rechazada']).default('pendiente'),
  descripcion: z.string().optional().or(z.literal('')),
  notas: z.string().optional().or(z.literal(''))
})

interface CotizacionFormProps {
  cotizacion?: any
  onSubmit: (data: CotizacionFormData & { archivo_pdf?: File }) => Promise<void>
  onClose: () => void
  isLoading?: boolean
}

export default function CotizacionForm({ cotizacion, onSubmit, onClose, isLoading }: CotizacionFormProps) {
  const { data: proveedores } = useProveedores()
  const { data: proyectos } = useProyectos()
  const { data: productos, refetch: refetchProductos } = useProductos()
  const ufValue = useUFValue()
  const crearProductoMutation = useCrearProducto()

  const [items, setItems] = useState<any[]>([])
  const [productoSeleccionado, setProductoSeleccionado] = useState('')
  const [cantidad, setCantidad] = useState(1)
  const [archivoPDF, setArchivoPDF] = useState<File | null>(null)
  const [nombreArchivo, setNombreArchivo] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [showNuevoProducto, setShowNuevoProducto] = useState(false)
  const [nuevoProductoData, setNuevoProductoData] = useState({
    nombre: '',
    codigo: '',
    precio_neto_clp: 0,
    precio_neto_uf: 0,
    iva_porcentaje: 19,
    unidad_medida: 'unidad',
    activo: true
  })

  const [lastEditedPrecioField, setLastEditedPrecioField] = useState<'clp' | 'uf' | null>(null)
  const [ivaExento, setIvaExento] = useState(false)
  const timeoutRefProducto = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cargar items cuando la cotización cambia
  useEffect(() => {
    if (cotizacion?.cotizacion_items && Array.isArray(cotizacion.cotizacion_items)) {
      console.log('Cargando items de cotización:', cotizacion.cotizacion_items)
      setItems(cotizacion.cotizacion_items)
    } else if (cotizacion?.items && Array.isArray(cotizacion.items)) {
      console.log('Cargando items (formato alternativo):', cotizacion.items)
      setItems(cotizacion.items)
    } else {
      console.log('No hay items para cargar')
      setItems([])
    }

    // Cargar nombre de archivo si existe
    if (cotizacion?.archivo_url) {
      const fileName = cotizacion.archivo_url.split('/').pop() || 'cotizacion.pdf'
      setNombreArchivo(fileName)
    }
  }, [cotizacion?.id])

  // Conversión automática de precios en nuevo producto
  useEffect(() => {
    if (timeoutRefProducto.current) clearTimeout(timeoutRefProducto.current)

    timeoutRefProducto.current = setTimeout(() => {
      if (lastEditedPrecioField === 'clp' && nuevoProductoData.precio_neto_clp > 0) {
        const precioEnUF = nuevoProductoData.precio_neto_clp / ufValue
        setNuevoProductoData(prev => ({
          ...prev,
          precio_neto_uf: Math.round(precioEnUF * 100) / 100
        }))
      } else if (lastEditedPrecioField === 'uf' && nuevoProductoData.precio_neto_uf > 0) {
        const precioEnCLP = nuevoProductoData.precio_neto_uf * ufValue
        setNuevoProductoData(prev => ({
          ...prev,
          precio_neto_clp: Math.round(precioEnCLP)
        }))
      }
    }, 500)

    return () => {
      if (timeoutRefProducto.current) clearTimeout(timeoutRefProducto.current)
    }
  }, [nuevoProductoData.precio_neto_clp, nuevoProductoData.precio_neto_uf, lastEditedPrecioField, ufValue])

  // Actualizar IVA cuando cambia ivaExento
  useEffect(() => {
    setNuevoProductoData(prev => ({
      ...prev,
      iva_porcentaje: ivaExento ? 0 : 19
    }))
  }, [ivaExento])

  const { register, handleSubmit, watch, formState: { errors }, setValue } = useForm({
    resolver: zodResolver(schema),
    defaultValues: cotizacion ? {
      numero: cotizacion.numero,
      proveedor_id: cotizacion.proveedor_id,
      proyecto_id: cotizacion.proyecto_id,
      fecha: cotizacion.fecha,
      moneda: cotizacion.moneda || 'CLP',
      monto_neto_clp: cotizacion.monto_neto_clp,
      monto_neto_uf: cotizacion.monto_neto_uf,
      iva_clp: cotizacion.iva_clp,
      iva_uf: cotizacion.iva_uf,
      monto_total_clp: cotizacion.monto_total_clp,
      monto_total_uf: cotizacion.monto_total_uf,
      estado: cotizacion.estado || 'pendiente',
      notas: cotizacion.notas || ''
    } : {
      moneda: 'CLP',
      estado: 'pendiente',
      fecha: new Date().toISOString().split('T')[0]
    }
  })

  const moneda = watch('moneda')

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.type !== 'application/pdf') {
        alert('Solo se permiten archivos PDF')
        return
      }
      if (file.size > 10 * 1024 * 1024) {
        alert('El archivo no debe exceder 10 MB')
        return
      }
      setArchivoPDF(file)
      setNombreArchivo(file.name)
    }
  }

  const agregarProducto = () => {
    const producto = productos?.find(p => p.id === productoSeleccionado)
    if (!producto || cantidad <= 0) return

    const precioNetoUnitario = moneda === 'CLP' ? producto.precio_neto_clp : producto.precio_neto_uf
    const subtotalNeto = precioNetoUnitario * cantidad
    const ivaRate = producto.iva_porcentaje / 100
    const subtotalIVA = subtotalNeto * ivaRate
    const subtotalTotal = subtotalNeto + subtotalIVA

    const subtotalNeto_CLP = moneda === 'CLP' ? subtotalNeto : subtotalNeto * ufValue
    const subtotalNeto_UF = moneda === 'CLP' ? subtotalNeto / ufValue : subtotalNeto
    const subtotalIVA_CLP = moneda === 'CLP' ? subtotalIVA : subtotalIVA * ufValue
    const subtotalIVA_UF = moneda === 'CLP' ? subtotalIVA / ufValue : subtotalIVA
    const subtotalTotal_CLP = moneda === 'CLP' ? subtotalTotal : subtotalTotal * ufValue
    const subtotalTotal_UF = moneda === 'CLP' ? subtotalTotal / ufValue : subtotalTotal

    const nuevoItem = {
      id: `temp-${Date.now()}`,
      producto_id: producto.id,
      descripcion: producto.nombre,
      cantidad,
      precio_neto_clp: producto.precio_neto_clp,
      precio_neto_uf: producto.precio_neto_uf,
      iva_porcentaje: producto.iva_porcentaje,
      subtotal_neto_clp: subtotalNeto_CLP,
      subtotal_neto_uf: subtotalNeto_UF,
      subtotal_iva_clp: subtotalIVA_CLP,
      subtotal_iva_uf: subtotalIVA_UF,
      subtotal_total_clp: subtotalTotal_CLP,
      subtotal_total_uf: subtotalTotal_UF
    }

    const nuevosItems = [...items, nuevoItem]
    setItems(nuevosItems)
    setProductoSeleccionado('')
    setCantidad(1)
    actualizarTotales(nuevosItems)
  }

  const actualizarTotales = (itemsList: any[]) => {
    const totalNeto_CLP = itemsList.reduce((sum, item) => sum + item.subtotal_neto_clp, 0)
    const totalNeto_UF = itemsList.reduce((sum, item) => sum + item.subtotal_neto_uf, 0)
    const totalIVA_CLP = itemsList.reduce((sum, item) => sum + item.subtotal_iva_clp, 0)
    const totalIVA_UF = itemsList.reduce((sum, item) => sum + item.subtotal_iva_uf, 0)
    const totalTotal_CLP = itemsList.reduce((sum, item) => sum + item.subtotal_total_clp, 0)
    const totalTotal_UF = itemsList.reduce((sum, item) => sum + item.subtotal_total_uf, 0)

    setValue('monto_neto_clp', Math.round(totalNeto_CLP))
    setValue('monto_neto_uf', Math.round(totalNeto_UF * 100) / 100)
    setValue('iva_clp', Math.round(totalIVA_CLP))
    setValue('iva_uf', Math.round(totalIVA_UF * 100) / 100)
    setValue('monto_total_clp', Math.round(totalTotal_CLP))
    setValue('monto_total_uf', Math.round(totalTotal_UF * 100) / 100)
  }

  const eliminarItem = (id: string) => {
    const nuevosItems = items.filter(i => i.id !== id)
    setItems(nuevosItems)
    actualizarTotales(nuevosItems)
  }

  const handleCrearProducto = async () => {
    try {
      await crearProductoMutation.mutateAsync(nuevoProductoData)
      setShowNuevoProducto(false)
      setNuevoProductoData({
        nombre: '',
        codigo: '',
        precio_neto_clp: 0,
        precio_neto_uf: 0,
        iva_porcentaje: 19,
        unidad_medida: 'unidad',
        activo: true
      })
      setIvaExento(false)
      refetchProductos()
    } catch (err) {
      console.error('Error:', err)
      alert('Error al crear producto')
    }
  }

  const onSubmitForm = async (data: any) => {
    if (items.length === 0) {
      alert('Debes agregar al menos un producto a la cotización')
      return
    }

    try {
      const dataConItems = {
        ...data,
        items: items.map(({ id, ...rest }) => rest),
        archivo_pdf: archivoPDF
      }
      console.log('Enviando datos:', dataConItems)
      await onSubmit(dataConItems)
    } catch (error) {
      console.error('Error:', error)
      alert('Error al guardar la cotización: ' + (error instanceof Error ? error.message : 'Error desconocido'))
    }
  }

  const totalNeto_CLP = items.reduce((sum, item) => sum + item.subtotal_neto_clp, 0)
  const totalNeto_UF = items.reduce((sum, item) => sum + item.subtotal_neto_uf, 0)
  const totalIVA_CLP = items.reduce((sum, item) => sum + item.subtotal_iva_clp, 0)
  const totalIVA_UF = items.reduce((sum, item) => sum + item.subtotal_iva_uf, 0)
  const totalTotal_CLP = items.reduce((sum, item) => sum + item.subtotal_total_clp, 0)
  const totalTotal_UF = items.reduce((sum, item) => sum + item.subtotal_total_uf, 0)

  return (
    <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-6">
      {/* Información básica */}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Información básica</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Número *</label>
            <input
              {...register('numero')}
              type="text"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
              placeholder="COT-001"
            />
            {errors.numero && <p className="text-red-500 text-xs mt-1">{String(errors.numero.message)}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Fecha *</label>
            <input
              {...register('fecha')}
              type="date"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            />
            {errors.fecha && <p className="text-red-500 text-xs mt-1">{String(errors.fecha.message)}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Proveedor *</label>
            <select
              {...register('proveedor_id')}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Seleccionar proveedor...</option>
              {proveedores?.map(p => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
            {errors.proveedor_id && <p className="text-red-500 text-xs mt-1">{String(errors.proveedor_id.message)}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Proyecto *</label>
            <select
              {...register('proyecto_id')}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Seleccionar proyecto...</option>
              {proyectos?.map(p => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
            {errors.proyecto_id && <p className="text-red-500 text-xs mt-1">{String(errors.proyecto_id.message)}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Moneda</label>
            <select
              {...register('moneda')}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="CLP">CLP</option>
              <option value="UF">UF</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
            <select
              {...register('estado')}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="pendiente">Pendiente</option>
              <option value="aprobada">Aprobada</option>
              <option value="rechazada">Rechazada</option>
            </select>
          </div>
        </div>
      </div>

      {/* Carga de PDF */}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Documento de Cotización</h3>
        <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 bg-slate-50">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            className="hidden"
          />
          
          {nombreArchivo ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <i className="ti ti-file-pdf text-red-600 text-2xl" />
                <div>
                  <p className="font-medium text-slate-900 text-sm">{nombreArchivo}</p>
                  <p className="text-xs text-slate-600">Archivo PDF cargado</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setArchivoPDF(null)
                  setNombreArchivo('')
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
                className="px-3 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200 text-xs font-medium"
              >
                Cambiar
              </button>
            </div>
          ) : (
            <div className="text-center">
              <i className="ti ti-cloud-upload text-slate-400 text-4xl mb-2 block" />
              <p className="text-sm font-medium text-slate-700 mb-1">Cargue el PDF de la cotización</p>
              <p className="text-xs text-slate-600 mb-4">Máximo 10 MB</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium"
              >
                <i className="ti ti-upload mr-1" /> Seleccionar archivo
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Items - resto igual al original */}
      <div>
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Items</h3>

        {/* Modal para nuevo producto */}
        {showNuevoProducto && (
          <div className="bg-slate-50 border border-slate-300 rounded-lg p-4 mb-4">
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Crear nuevo producto</h4>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <input
                type="text"
                placeholder="Nombre *"
                value={nuevoProductoData.nombre}
                onChange={(e) => setNuevoProductoData({ ...nuevoProductoData, nombre: e.target.value })}
                className="col-span-2 px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
              <input
                type="text"
                placeholder="Código"
                value={nuevoProductoData.codigo}
                onChange={(e) => setNuevoProductoData({ ...nuevoProductoData, codigo: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-md text-sm"
              />
              <select
                value={nuevoProductoData.unidad_medida}
                onChange={(e) => setNuevoProductoData({ ...nuevoProductoData, unidad_medida: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-md text-sm"
              >
                <option value="unidad">Unidad</option>
                <option value="metro">Metro</option>
                <option value="kilo">Kilo</option>
                <option value="litro">Litro</option>
                <option value="m2">m²</option>
                <option value="m3">m³</option>
                <option value="gl">Global (gl)</option>
              </select>

              <div>
                <label className="text-xs text-slate-600">Precio Neto CLP</label>
                <input
                  type="number"
                  step="any"
                  placeholder="0"
                  value={nuevoProductoData.precio_neto_clp || ''}
                  onFocus={() => setLastEditedPrecioField('clp')}
                  onChange={(e) => setNuevoProductoData({ ...nuevoProductoData, precio_neto_clp: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-slate-600">Precio Neto UF</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0"
                  value={nuevoProductoData.precio_neto_uf || ''}
                  onFocus={() => setLastEditedPrecioField('uf')}
                  onChange={(e) => setNuevoProductoData({ ...nuevoProductoData, precio_neto_uf: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div className="col-span-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ivaExento}
                    onChange={(e) => setIvaExento(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <span className="text-xs text-slate-700 font-medium">Exento de IVA</span>
                </label>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCrearProducto}
                disabled={!nuevoProductoData.nombre || crearProductoMutation.isPending}
                className="flex-1 px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 text-xs font-medium"
              >
                {crearProductoMutation.isPending ? 'Creando...' : 'Crear producto'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNuevoProducto(false)
                  setIvaExento(false)
                }}
                className="flex-1 px-3 py-2 bg-slate-300 text-slate-900 rounded-md hover:bg-slate-400 text-xs font-medium"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Producto</label>
            <select
              value={productoSeleccionado}
              onChange={(e) => setProductoSeleccionado(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Seleccionar...</option>
              {productos?.map(p => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cantidad</label>
            <input
              type="number"
              value={cantidad}
              onChange={(e) => setCantidad(Number(e.target.value))}
              min="1"
              step="0.01"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={agregarProducto}
              className="flex-1 px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm font-medium"
            >
              Agregar
            </button>
            <button
              type="button"
              onClick={() => setShowNuevoProducto(true)}
              className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-xs font-medium"
            >
              + Nuevo
            </button>
          </div>
        </div>

        {/* Tabla de items */}
        {items.length > 0 && (
          <div className="border border-slate-300 rounded-lg overflow-hidden overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  <th className="px-3 py-2 text-left min-w-32">Descripción</th>
                  <th className="px-3 py-2 text-right min-w-16">Cantidad</th>
                  <th className="px-3 py-2 text-right min-w-20">Precio Neto</th>
                  <th className="px-3 py-2 text-right min-w-20">Subtotal Neto</th>
                  <th className="px-3 py-2 text-right min-w-16">IVA %</th>
                  <th className="px-3 py-2 text-right min-w-16">IVA</th>
                  <th className="px-3 py-2 text-right min-w-20">Total</th>
                  <th className="px-3 py-2 text-center min-w-10">Acción</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-200">
                    <td className="px-3 py-2">{item.descripcion}</td>
                    <td className="px-3 py-2 text-right">{item.cantidad}</td>
                    <td className="px-3 py-2 text-right">
                      {moneda === 'CLP'
                        ? `$${item.precio_neto_clp.toLocaleString('es-CL')}`
                        : `${item.precio_neto_uf.toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF`
                      }
                    </td>
                    <td className="px-3 py-2 text-right font-medium">
                      {moneda === 'CLP'
                        ? `$${Math.round(item.subtotal_neto_clp).toLocaleString('es-CL')}`
                        : `${item.subtotal_neto_uf.toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF`
                      }
                    </td>
                    <td className="px-3 py-2 text-right">{item.iva_porcentaje}%</td>
                    <td className="px-3 py-2 text-right">
                      {moneda === 'CLP'
                        ? `$${Math.round(item.subtotal_iva_clp).toLocaleString('es-CL')}`
                        : `${item.subtotal_iva_uf.toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF`
                      }
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {moneda === 'CLP'
                        ? `$${Math.round(item.subtotal_total_clp).toLocaleString('es-CL')}`
                        : `${item.subtotal_total_uf.toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF`
                      }
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => eliminarItem(item.id)}
                        className="text-red-600 hover:text-red-800 font-medium"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-semibold border-t-2 border-slate-300">
                  <td colSpan={3} className="px-3 py-2 text-right">Subtotal Neto:</td>
                  <td className="px-3 py-2 text-right">
                    {moneda === 'CLP'
                      ? `$${Math.round(totalNeto_CLP).toLocaleString('es-CL')}`
                      : `${totalNeto_UF.toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF`
                    }
                  </td>
                  <td colSpan={2} />
                  <td />
                </tr>
                <tr className="bg-slate-50 font-semibold border-b border-slate-300">
                  <td colSpan={3} className="px-3 py-2 text-right">IVA Total:</td>
                  <td className="px-3 py-2 text-right">
                    {moneda === 'CLP'
                      ? `$${Math.round(totalIVA_CLP).toLocaleString('es-CL')}`
                      : `${totalIVA_UF.toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF`
                    }
                  </td>
                  <td colSpan={2} />
                  <td />
                </tr>
                <tr className="bg-blue-100 font-bold border-t-2 border-blue-300">
                  <td colSpan={3} className="px-3 py-2 text-right">TOTAL:</td>
                  <td className="px-3 py-2 text-right text-blue-900">
                    {moneda === 'CLP'
                      ? `$${Math.round(totalTotal_CLP).toLocaleString('es-CL')}`
                      : `${totalTotal_UF.toLocaleString('es-CL', { maximumFractionDigits: 2 })} UF`
                    }
                  </td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Notas */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Notas</label>
        <textarea
          {...register('notas')}
          rows={2}
          className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
          placeholder="Notas adicionales..."
        />
      </div>

      {/* Botones */}
      <div className="flex gap-3 pt-4 border-t border-slate-200">
        <button
          type="submit"
          disabled={isLoading}
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
        >
          {isLoading ? 'Guardando...' : 'Guardar cotización'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 px-4 py-2 bg-slate-200 text-slate-900 rounded-md hover:bg-slate-300 text-sm font-medium"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}