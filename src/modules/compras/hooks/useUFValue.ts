import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'

export function useUFValue() {
  const [ufValue, setUfValue] = useState<number>(41200)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchUFValue = async () => {
      try {
        // Primero intenta obtener de Supabase (cache)
        const today = new Date().toISOString().split('T')[0]
        const { data } = await supabase
          .from('uf_values')
          .select('valor')
          .eq('fecha', today)
          .single()

        if (data?.valor) {
          setUfValue(data.valor)
          setLoading(false)
          return
        }

        // Si no existe, llama la función sin autenticación
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/update-uf-node`
        )

        const result = await response.json()
        if (result.success) {
          setUfValue(result.valor)
        }
      } catch (error) {
        console.error('Error fetching UF value:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchUFValue()
  }, [])

  return ufValue
}