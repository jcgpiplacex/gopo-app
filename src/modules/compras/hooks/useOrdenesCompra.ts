import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../lib/supabase'
import type { OrdenCompraFormData } from '../types'

const ORDENES_COMPRA_KEY = ['ordenes_compra']

export function useOrdenesCompra() {
  return useQuery({
    queryKey: ORDENES_COMPRA_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ordenes_compra')
        .select('*, items:orden_compra_items(*)')
        .order('fecha', { ascending: false })

      if (error) throw error
      return data
    }
  })
}

export function useOrdenCompra(id: string) {
  return useQuery({
    queryKey: [...ORDENES_COMPRA_KEY, id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ordenes_compra')
        .select('*, items:orden_compra_items(*)')
        .eq('id', id)
        .single()

      if (error) throw error
      return data
    },
    enabled: !!id
  })
}

export function useCrearOrdenCompra() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: any) => {
      const { items, ...ordenCompraData } = data

      // Solo mantener los campos que existen en la tabla ordenes_compra
      const datosLimpios = {
        numero: ordenCompraData.numero,
        proveedor_id: ordenCompraData.proveedor_id,
        proyecto_id: ordenCompraData.proyecto_id,
        cotizacion_id: ordenCompraData.cotizacion_id,
        fecha: ordenCompraData.fecha,
        moneda: ordenCompraData.moneda,
        uf_valor_referencia: ordenCompraData.uf_valor_referencia,
        monto_neto_clp: Math.round(ordenCompraData.monto_neto_clp || 0),
        monto_neto_uf: Math.round((ordenCompraData.monto_neto_uf || 0) * 100) / 100,
        iva_clp: Math.round(ordenCompraData.iva_clp || 0),
        iva_uf: Math.round((ordenCompraData.iva_uf || 0) * 100) / 100,
        monto_total_clp: Math.round(ordenCompraData.monto_total_clp || 0),
        monto_total_uf: Math.round((ordenCompraData.monto_total_uf || 0) * 100) / 100,
        estado: ordenCompraData.estado,
        notas: ordenCompraData.notas
      }

      // 1. Insertar la orden de compra
      const { data: ordenCompra, error: errorOrden } = await supabase
        .from('ordenes_compra')
        .insert([datosLimpios])
        .select()
        .single()

      if (errorOrden) throw errorOrden

      // 2. Insertar los items
      if (items && items.length > 0) {
        const itemsConOrdenId = items.map((item: any) => {
          const itemData: any = {
            orden_compra_id: ordenCompra.id,
            producto_id: item.producto_id,
            descripcion: item.descripcion,
            cantidad: item.cantidad,
            iva_porcentaje: item.iva_porcentaje,
          }

          // Campos opcionales que pueden existir
          if (item.numero_item) itemData.numero_item = item.numero_item
          if (item.producto_codigo) itemData.producto_codigo = item.producto_codigo
          if (item.unidad_medida) itemData.unidad_medida = item.unidad_medida
          if (item.precio_unitario_clp !== undefined) itemData.precio_unitario_clp = item.precio_unitario_clp
          if (item.precio_unitario_uf !== undefined) itemData.precio_unitario_uf = item.precio_unitario_uf

          // Subtotales (mapeando de los nombres correctos)
          if (item.subtotal_neto_clp !== undefined) itemData.subtotal_neto_clp = Math.round(item.subtotal_neto_clp || 0)
          if (item.subtotal_neto_uf !== undefined) itemData.subtotal_neto_uf = Math.round((item.subtotal_neto_uf || 0) * 100) / 100
          if (item.subtotal_iva_clp !== undefined) itemData.subtotal_iva_clp = Math.round(item.subtotal_iva_clp || 0)
          if (item.subtotal_iva_uf !== undefined) itemData.subtotal_iva_uf = Math.round((item.subtotal_iva_uf || 0) * 100) / 100
          if (item.subtotal_total_clp !== undefined) itemData.subtotal_total_clp = Math.round(item.subtotal_total_clp || 0)
          if (item.subtotal_total_uf !== undefined) itemData.subtotal_total_uf = Math.round((item.subtotal_total_uf || 0) * 100) / 100

          return itemData
        })

        const { error: errorItems } = await supabase
          .from('orden_compra_items')
          .insert(itemsConOrdenId)

        if (errorItems) throw errorItems
      }

      return ordenCompra
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDENES_COMPRA_KEY })
    }
  })
}

export function useActualizarOrdenCompra() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, ...data }: any) => {
      const { items, ...ordenCompraData } = data

      // Solo mantener los campos que existen en la tabla ordenes_compra
      const datosLimpios = {
        numero: ordenCompraData.numero,
        proveedor_id: ordenCompraData.proveedor_id,
        proyecto_id: ordenCompraData.proyecto_id,
        cotizacion_id: ordenCompraData.cotizacion_id,
        fecha: ordenCompraData.fecha,
        moneda: ordenCompraData.moneda,
        uf_valor_referencia: ordenCompraData.uf_valor_referencia,
        monto_neto_clp: Math.round(ordenCompraData.monto_neto_clp || 0),
        monto_neto_uf: Math.round((ordenCompraData.monto_neto_uf || 0) * 100) / 100,
        iva_clp: Math.round(ordenCompraData.iva_clp || 0),
        iva_uf: Math.round((ordenCompraData.iva_uf || 0) * 100) / 100,
        monto_total_clp: Math.round(ordenCompraData.monto_total_clp || 0),
        monto_total_uf: Math.round((ordenCompraData.monto_total_uf || 0) * 100) / 100,
        estado: ordenCompraData.estado,
        notas: ordenCompraData.notas
      }

      // 1. Actualizar orden de compra
      const { data: ordenCompra, error: errorOrden } = await supabase
        .from('ordenes_compra')
        .update(datosLimpios)
        .eq('id', id)
        .select()
        .single()

      if (errorOrden) throw errorOrden

      // 2. Reemplazar items
      if (items && items.length > 0) {
        await supabase
          .from('orden_compra_items')
          .delete()
          .eq('orden_compra_id', id)

        const itemsConOrdenId = items.map((item: any) => {
          const itemData: any = {
            orden_compra_id: id,
            producto_id: item.producto_id,
            descripcion: item.descripcion,
            cantidad: item.cantidad,
            iva_porcentaje: item.iva_porcentaje,
          }

          // Campos opcionales que pueden existir
          if (item.numero_item) itemData.numero_item = item.numero_item
          if (item.producto_codigo) itemData.producto_codigo = item.producto_codigo
          if (item.unidad_medida) itemData.unidad_medida = item.unidad_medida
          if (item.precio_unitario_clp !== undefined) itemData.precio_unitario_clp = item.precio_unitario_clp
          if (item.precio_unitario_uf !== undefined) itemData.precio_unitario_uf = item.precio_unitario_uf

          // Subtotales (mapeando de los nombres correctos)
          if (item.subtotal_neto_clp !== undefined) itemData.subtotal_neto_clp = Math.round(item.subtotal_neto_clp || 0)
          if (item.subtotal_neto_uf !== undefined) itemData.subtotal_neto_uf = Math.round((item.subtotal_neto_uf || 0) * 100) / 100
          if (item.subtotal_iva_clp !== undefined) itemData.subtotal_iva_clp = Math.round(item.subtotal_iva_clp || 0)
          if (item.subtotal_iva_uf !== undefined) itemData.subtotal_iva_uf = Math.round((item.subtotal_iva_uf || 0) * 100) / 100
          if (item.subtotal_total_clp !== undefined) itemData.subtotal_total_clp = Math.round(item.subtotal_total_clp || 0)
          if (item.subtotal_total_uf !== undefined) itemData.subtotal_total_uf = Math.round((item.subtotal_total_uf || 0) * 100) / 100

          return itemData
        })

        const { error: errorItems } = await supabase
          .from('orden_compra_items')
          .insert(itemsConOrdenId)

        if (errorItems) throw errorItems
      }

      return ordenCompra
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDENES_COMPRA_KEY })
    }
  })
}

export function useEliminarOrdenCompra() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('ordenes_compra')
        .delete()
        .eq('id', id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDENES_COMPRA_KEY })
    }
  })
}