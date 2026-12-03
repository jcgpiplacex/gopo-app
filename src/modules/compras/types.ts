export type TipoCuenta = 'corriente' | 'ahorro' | 'vista' | 'otro'
export type EstadoCotizacion = 'pendiente' | 'aprobada' | 'rechazada'
export type EstadoOrdenCompra = 'borrador' | 'enviada' | 'recibida' | 'cancelada'
export type EstadoFacturaRecibida = 'pendiente' | 'pagada' | 'vencida'
export type Moneda = 'CLP' | 'UF'

// === PROVEEDORES ===
export interface Proveedor {
  id: string
  nombre: string
  rut: string
  banco?: string
  numero_cuenta?: string
  tipo_cuenta?: TipoCuenta
  email: string
  telefono?: string
  contacto?: string
  calle_numero?: string
  comuna?: string
  region?: string
  notas?: string
  activo: boolean
  created_at: string
  updated_at: string
}

export interface ProveedorFormData {
  nombre: string
  rut: string
  banco?: string
  numero_cuenta?: string
  tipo_cuenta?: TipoCuenta
  email: string
  telefono?: string
  contacto?: string
  calle_numero?: string
  comuna?: string
  region?: string
  notas?: string
  activo: boolean
}

// === PRODUCTOS ===
export interface Producto {
  id: string
  nombre: string
  descripcion?: string
  codigo?: string
  precio_neto_clp: number
  precio_neto_uf: number
  precio_unitario_clp: number  // Total con IVA
  precio_unitario_uf: number   // Total con IVA
  iva_porcentaje: number
  unidad_medida: string
  activo: boolean
  notas?: string
  created_at: string
  updated_at: string
}

export interface ProductoFormData {
  nombre: string
  descripcion?: string
  codigo?: string
  precio_neto_clp: number
  precio_neto_uf: number
  iva_porcentaje: number
  unidad_medida: string
  activo: boolean
  notas?: string
}

// === COTIZACIONES ===
export interface CotizacionItem {
  id: string
  cotizacion_id: string
  producto_id: string
  descripcion?: string
  cantidad: number
  precio_neto_clp?: number
  precio_neto_uf?: number
  iva_clp?: number
  iva_uf?: number
  subtotal_neto_clp?: number
  subtotal_neto_uf?: number
  subtotal_iva_clp?: number
  subtotal_iva_uf?: number
  subtotal_total_clp?: number
  subtotal_total_uf?: number
}

export interface Cotizacion {
  id: string
  numero: string
  proveedor_id: string
  proyecto_id: string
  fecha: string
  moneda: Moneda
  uf_valor_referencia?: number
  monto_neto_clp?: number
  monto_neto_uf?: number
  iva_clp?: number
  iva_uf?: number
  monto_total_clp?: number
  monto_total_uf?: number
  estado: EstadoCotizacion
  descripcion?: string
  notas?: string
  archivo_url?: string  // URL del PDF en Supabase Storage
  items?: CotizacionItem[]
  cotizacion_items?: CotizacionItem[]  // Alias para compatibilidad con query de Supabase
  created_at: string
  updated_at: string
}

export interface CotizacionFormData {
  numero: string
  proveedor_id: string
  proyecto_id: string
  fecha: string
  moneda: Moneda
  uf_valor_referencia?: number
  monto_neto_clp?: number
  monto_neto_uf?: number
  iva_clp?: number
  iva_uf?: number
  monto_total_clp?: number
  monto_total_uf?: number
  estado: EstadoCotizacion
  descripcion?: string
  notas?: string
}

// === ÓRDENES DE COMPRA ===
export interface OrdenCompraItem {
  id: string
  orden_compra_id: string
  producto_id: string
  descripcion?: string
  cantidad: number
  precio_unitario_clp?: number
  precio_unitario_uf?: number
  subtotal_clp?: number
  subtotal_uf?: number
}

export interface OrdenCompra {
  id: string
  numero: string
  proveedor_id: string
  proyecto_id: string
  cotizacion_id?: string
  fecha: string
  moneda: Moneda
  uf_valor_referencia?: number
  monto_clp?: number
  monto_uf?: number
  estado: EstadoOrdenCompra
  descripcion?: string
  notas?: string
  items?: OrdenCompraItem[]
  created_at: string
  updated_at: string
}

export interface OrdenCompraFormData {
  numero: string
  proveedor_id: string
  proyecto_id: string
  cotizacion_id?: string
  fecha: string
  moneda: Moneda
  uf_valor_referencia?: number
  monto_clp?: number
  monto_uf?: number
  estado: EstadoOrdenCompra
  descripcion?: string
  notas?: string
  items?: OrdenCompraItem[]
}

// === FACTURAS RECIBIDAS ===
export interface FacturaRecibida {
  id: string
  numero_factura: string
  proveedor_id: string
  proyecto_id: string
  orden_compra_id?: string
  fecha_factura: string
  fecha_vencimiento?: string
  moneda: Moneda
  uf_valor_referencia?: number
  monto_clp?: number
  monto_uf?: number
  estado: EstadoFacturaRecibida
  banco_pago?: string
  archivo_url?: string
  notas?: string
  created_at: string
  updated_at: string
}

export interface FacturaRecibidaFormData {
  numero_factura: string
  proveedor_id: string
  proyecto_id: string
  orden_compra_id?: string
  fecha_factura: string
  fecha_vencimiento?: string
  moneda: Moneda
  uf_valor_referencia?: number
  monto_clp?: number
  monto_uf?: number
  estado: EstadoFacturaRecibida
  banco_pago?: string
  notas?: string
}