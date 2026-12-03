import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../../lib/supabase'
import type { Cotizacion, CotizacionFormData } from '../types'

const COTIZACIONES_KEY = ['cotizaciones']

export function useCotizaciones() {
  return useQuery({
    queryKey: COTIZACIONES_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cotizaciones')
        .select('*, cotizacion_items(*)')
        .order('fecha', { ascending: false })

      if (error) throw error
      return data as Cotizacion[]
    }
  })
}

export function useCotizacion(id: string) {
  return useQuery({
    queryKey: [...COTIZACIONES_KEY, id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cotizaciones')
        .select('*, cotizacion_items(*)')
        .eq('id', id)
        .single()

      if (error) throw error
      return data as Cotizacion
    },
    enabled: !!id
  })
}

// Upload PDF a Supabase Storage
export function useUploadCotizacionPDF() {
  return useMutation({
    mutationFn: async ({ file, cotizacionId }: { file: File; cotizacionId: string }) => {
      if (!file.type.includes('pdf')) {
        throw new Error('Solo se permiten archivos PDF')
      }

      const fileName = `cotizacion-${cotizacionId}-${Date.now()}.pdf`
      const filePath = `cotizaciones/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('compras')
        .upload(filePath, file, { upsert: false })

      if (uploadError) throw uploadError

      // Obtener URL pública
      const { data } = supabase.storage
        .from('compras')
        .getPublicUrl(filePath)

      return data.publicUrl
    }
  })
}

export function useCrearCotizacion() {
  const queryClient = useQueryClient()
  const uploadPDF = useUploadCotizacionPDF()

  return useMutation({
    mutationFn: async (data: CotizacionFormData & { archivo_pdf?: File }) => {
      // Separar items y archivo PDF del resto de datos
      const { items, archivo_pdf, ...cotizacionData } = data as any

      // Si hay PDF, subirlo a Storage
      let archivo_url = null
      if (archivo_pdf && cotizacionData.id) {
        try {
          archivo_url = await uploadPDF.mutateAsync({
            file: archivo_pdf,
            cotizacionId: cotizacionData.id
          })
        } catch (err) {
          console.error('Error al subir PDF:', err)
          // Continuar sin PDF si falla
        }
      }

      // Limpiar y asegurar tipos correctos
      const datosLimpios = {
        ...cotizacionData,
        archivo_url,
        monto_neto_clp: Math.round(cotizacionData.monto_neto_clp || 0),
        monto_neto_uf: Math.round((cotizacionData.monto_neto_uf || 0) * 100) / 100,
        iva_clp: Math.round(cotizacionData.iva_clp || 0),
        iva_uf: Math.round((cotizacionData.iva_uf || 0) * 100) / 100,
        monto_total_clp: Math.round(cotizacionData.monto_total_clp || 0),
        monto_total_uf: Math.round((cotizacionData.monto_total_uf || 0) * 100) / 100
      }

      // 1. Insertar la cotización
      const { data: cotizacion, error: errorCotizacion } = await supabase
        .from('cotizaciones')
        .insert([datosLimpios])
        .select()
        .single()

      if (errorCotizacion) throw errorCotizacion

      // 2. Insertar los items si existen
      if (items && items.length > 0) {
        const itemsConCotizacionId = items.map((item: any) => ({
          ...item,
          cotizacion_id: cotizacion.id
        }))

        const { error: errorItems } = await supabase
          .from('cotizacion_items')
          .insert(itemsConCotizacionId)

        if (errorItems) throw errorItems
      }

      return cotizacion
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COTIZACIONES_KEY })
    }
  })
}

export function useActualizarCotizacion() {
  const queryClient = useQueryClient()
  const uploadPDF = useUploadCotizacionPDF()

  return useMutation({
    mutationFn: async (params: { id: string; data: CotizacionFormData & { archivo_pdf?: File } }) => {
      const { id, data } = params
      const { items, archivo_pdf, ...cotizacionData } = data as any

      console.log('Actualizando cotización:', id)
      console.log('Datos:', cotizacionData)
      console.log('Items:', items)

      // Si hay PDF, subirlo a Storage
      let archivo_url = cotizacionData.archivo_url
      if (archivo_pdf) {
        try {
          archivo_url = await uploadPDF.mutateAsync({
            file: archivo_pdf,
            cotizacionId: id
          })
        } catch (err) {
          console.error('Error al subir PDF:', err)
          // Continuar sin cambiar PDF si falla
        }
      }

      // Limpiar y asegurar tipos correctos
      const datosLimpios = {
        ...cotizacionData,
        archivo_url,
        monto_neto_clp: Math.round(cotizacionData.monto_neto_clp || 0),
        monto_neto_uf: Math.round((cotizacionData.monto_neto_uf || 0) * 100) / 100,
        iva_clp: Math.round(cotizacionData.iva_clp || 0),
        iva_uf: Math.round((cotizacionData.iva_uf || 0) * 100) / 100,
        monto_total_clp: Math.round(cotizacionData.monto_total_clp || 0),
        monto_total_uf: Math.round((cotizacionData.monto_total_uf || 0) * 100) / 100
      }

      // 1. Actualizar la cotización
      const { data: cotizacion, error: errorCotizacion } = await supabase
        .from('cotizaciones')
        .update(datosLimpios)
        .eq('id', id)
        .select()
        .single()

      if (errorCotizacion) {
        console.error('Error actualizando cotización:', errorCotizacion)
        throw errorCotizacion
      }

      // 2. Eliminar items anteriores
      const { error: deleteError } = await supabase
        .from('cotizacion_items')
        .delete()
        .eq('cotizacion_id', id)

      if (deleteError) {
        console.error('Error eliminando items:', deleteError)
        throw deleteError
      }

      // 3. Insertar nuevos items si existen
      if (items && items.length > 0) {
        const itemsConCotizacionId = items.map((item: any) => {
          // Eliminar propiedades temporales o de base de datos
          const { id: tempId, cotizacion_items, ...itemData } = item
          return {
            ...itemData,
            cotizacion_id: id
          }
        })

        console.log('Insertando items:', itemsConCotizacionId)

        const { error: errorItems } = await supabase
          .from('cotizacion_items')
          .insert(itemsConCotizacionId)

        if (errorItems) {
          console.error('Error insertando items:', errorItems)
          throw errorItems
        }
      }

      return cotizacion
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COTIZACIONES_KEY })
    }
  })
}

export function useEliminarCotizacion() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('cotizaciones')
        .delete()
        .eq('id', id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COTIZACIONES_KEY })
    }
  })
}

export function useCrearCotizacionItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: any) => {
      const { data: item, error } = await supabase
        .from('cotizacion_items')
        .insert([data])
        .select()
        .single()

      if (error) throw error
      return item
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COTIZACIONES_KEY })
    }
  })
}

export function useEliminarCotizacionItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('cotizacion_items')
        .delete()
        .eq('id', id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: COTIZACIONES_KEY })
    }
  })
}