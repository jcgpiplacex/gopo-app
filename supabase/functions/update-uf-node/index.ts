import { createClient } from "https://esm.sh/@supabase/supabase-js@2.33.1"

const supabaseUrl = Deno.env.get("SUPABASE_URL")!
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
const supabase = createClient(supabaseUrl, supabaseKey)

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    })
  }

  try {
    const today = new Date().toISOString().split("T")[0]
    
    const { data: existing } = await supabase
      .from("uf_values")
      .select("valor")
      .eq("fecha", today)
      .single()
    
    if (existing) {
      return new Response(
        JSON.stringify({ success: true, fecha: today, valor: existing.valor }),
        { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }
      )
    }
    
    // Valor fijo por ahora (puedes actualizarlo manualmente)
    const ufValue = 41412.34
    
    const { error } = await supabase
      .from("uf_values")
      .insert({ fecha: today, valor: ufValue })
    
    if (error) throw error
    
    return new Response(
      JSON.stringify({ success: true, fecha: today, valor: ufValue }),
      { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } }
    )
  }
})