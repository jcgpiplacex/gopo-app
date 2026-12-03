import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

interface OrdenCompraPDFProps {
  ordenCompra: any
  items: any[]
  proveedor: any
  proyecto: any
  empresa: any
}

export async function generarOrdenCompraPDF({
  ordenCompra,
  items,
  proveedor,
  proyecto,
  empresa
}: OrdenCompraPDFProps) {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
        .header { display: flex; justify-content: space-between; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
        .empresa-info { width: 45%; }
        .oc-info { width: 45%; text-align: right; }
        .empresa-info h2 { margin: 0; font-size: 16px; }
        .empresa-info p { margin: 5px 0; font-size: 12px; }
        .oc-info h3 { margin: 0; font-size: 14px; }
        .oc-info p { margin: 3px 0; font-size: 11px; }
        .proveedor-info { margin: 20px 0; }
        .proveedor-info h3 { margin: 0 0 10px 0; font-size: 13px; font-weight: bold; }
        .proveedor-info p { margin: 3px 0; font-size: 11px; }
        .proveedor-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 11px; }
        .items-table th { background-color: #f0f0f0; border: 1px solid #ddd; padding: 8px; text-align: left; font-weight: bold; }
        .items-table td { border: 1px solid #ddd; padding: 8px; }
        .items-table .text-right { text-align: right; }
        .items-table .text-center { text-align: center; }
        .totals-section { margin-top: 20px; width: 50%; margin-left: auto; }
        .total-row { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #ddd; font-size: 12px; }
        .total-row.final { font-weight: bold; font-size: 14px; border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 10px 0; background-color: #f0f0f0; }
        .condiciones { margin-top: 20px; font-size: 10px; }
        .condiciones h4 { margin: 10px 0 5px 0; font-weight: bold; }
        .condiciones p { margin: 2px 0; }
        .firma { margin-top: 40px; text-align: center; font-size: 11px; }
      </style>
    </head>
    <body>
      <!-- ENCABEZADO -->
      <div class="header">
        <div class="empresa-info">
          <h2>${empresa?.nombre || 'DUOTEMPUS SPA'}</h2>
          <p><strong>Giro:</strong> ${empresa?.giro || 'Diseño y Construcción'}</p>
          <p><strong>Dirección:</strong> ${empresa?.direccion || ''}</p>
          <p><strong>RUT:</strong> ${empresa?.rut || ''}</p>
          <p><strong>Sitio Web:</strong> ${empresa?.sitio_web || 'https://duotempus.com'}</p>
        </div>
        <div class="oc-info">
          <h3>ORDEN DE COMPRA</h3>
          <p><strong>Número:</strong> ${ordenCompra.numero}</p>
          <p><strong>Fecha:</strong> ${new Date(ordenCompra.fecha).toLocaleDateString('es-CL')}</p>
          <p><strong>Valor UF Día:</strong> ${ordenCompra.valor_uf_dia?.toLocaleString('es-CL', { maximumFractionDigits: 2 })}</p>
        </div>
      </div>

      <!-- DATOS DEL PROVEEDOR Y PROYECTO -->
      <div class="proveedor-grid">
        <div class="proveedor-info">
          <h3>PROVEEDOR:</h3>
          <p><strong>${proveedor?.nombre || ''}</strong></p>
          <p>Contacto: ${proveedor?.contacto || ''}</p>
          <p>Dirección: ${proveedor?.direccion || ''}</p>
          <p>RUT: ${proveedor?.rut || ''}</p>
          <p>Teléfono: ${proveedor?.telefono || ''}</p>
          <p>Correo: ${proveedor?.correo || ''}</p>
        </div>
        <div class="proveedor-info">
          <h3>PROYECTO:</h3>
          <p><strong>${proyecto?.nombre || ''}</strong></p>
          <p>Dirección: ${proyecto?.direccion || ''}</p>
          <p>Comuna: ${proyecto?.comuna || ''}</p>
        </div>
      </div>

      <!-- TABLA DE ITEMS -->
      <table class="items-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Descripción</th>
            <th>Un.</th>
            <th class="text-right">Cantidad</th>
            <th class="text-right">Precio Unitario</th>
            <th class="text-right">Subtotal Neto</th>
            <th class="text-right">IVA %</th>
            <th class="text-right">Monto IVA</th>
            <th class="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item) => `
            <tr>
              <td class="text-center">${item.numero_item}</td>
              <td>${item.descripcion}</td>
              <td>${item.unidad_medida}</td>
              <td class="text-right">${item.cantidad}</td>
              <td class="text-right">$${item.precio_neto_clp?.toLocaleString('es-CL') || '0'}</td>
              <td class="text-right">$${Math.round(item.subtotal_neto_clp || 0).toLocaleString('es-CL')}</td>
              <td class="text-right">${item.iva_porcentaje || 19}%</td>
              <td class="text-right">$${Math.round(item.subtotal_iva_clp || 0).toLocaleString('es-CL')}</td>
              <td class="text-right"><strong>$${Math.round(item.subtotal_total_clp || 0).toLocaleString('es-CL')}</strong></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <!-- TOTALES -->
      <div class="totals-section">
        <div class="total-row">
          <span>Costo Directo:</span>
          <span>$${Math.round(ordenCompra.costo_directo_clp || 0).toLocaleString('es-CL')}</span>
        </div>
        ${ordenCompra.descuento_clp ? `
          <div class="total-row">
            <span>Descuento:</span>
            <span>-$${Math.round(ordenCompra.descuento_clp).toLocaleString('es-CL')}</span>
          </div>
        ` : ''}
        <div class="total-row">
          <span>Monto Neto:</span>
          <span>$${Math.round(ordenCompra.monto_neto_clp || 0).toLocaleString('es-CL')}</span>
        </div>
        <div class="total-row">
          <span>IVA (19%):</span>
          <span>$${Math.round(ordenCompra.iva_clp || 0).toLocaleString('es-CL')}</span>
        </div>
        <div class="total-row final">
          <span>TOTAL:</span>
          <span>$${Math.round(ordenCompra.monto_total_clp || 0).toLocaleString('es-CL')}</span>
        </div>
      </div>

      <!-- CONDICIONES -->
      <div class="condiciones">
        ${ordenCompra.forma_pago ? `
          <h4>Forma de Pago:</h4>
          <p>${ordenCompra.forma_pago}</p>
        ` : ''}
        ${ordenCompra.validez_oferta ? `
          <h4>Validez de la Oferta:</h4>
          <p>${ordenCompra.validez_oferta}</p>
        ` : ''}
        ${ordenCompra.plazo_inicio ? `
          <h4>Plazo de Inicio:</h4>
          <p>${ordenCompra.plazo_inicio}</p>
        ` : ''}
        ${ordenCompra.notas_exclusiones ? `
          <h4>Nota: Exclusiones</h4>
          <p>${ordenCompra.notas_exclusiones}</p>
        ` : ''}
      </div>

      <!-- FIRMA -->
      <div class="firma">
        <p style="margin-top: 40px;">_______________________________</p>
        <p>${ordenCompra.autoriza_nombre || 'Autoriza'}</p>
        <p>${ordenCompra.autoriza_cargo || ''}</p>
      </div>
    </body>
    </html>
  `

  // Crear contenedor temporal
  const element = document.createElement('div')
  element.innerHTML = html
  document.body.appendChild(element)

  try {
    // Convertir HTML a canvas
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      allowTaint: true
    })

    // Crear PDF
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })

    const imgWidth = 210 // A4 width
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    let heightLeft = imgHeight

    let position = 0
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
    heightLeft -= 297 // A4 height

    while (heightLeft >= 0) {
      position = heightLeft - imgHeight
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= 297
    }

    // Descargar
    pdf.save(`OC-${ordenCompra.numero}.pdf`)
  } finally {
    document.body.removeChild(element)
  }
}