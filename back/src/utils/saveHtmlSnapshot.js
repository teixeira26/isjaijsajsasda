import fs from 'fs';
import path from 'path';

export const saveHtmlSnapshot = (response, label = 'snapshot') => {
  try {
    const html = response?.data;
    if (!html) {
      console.warn('⚠️ No hay HTML para guardar (response.data vacío)');
      return;
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const url = response?.config?.url || 'unknown-url';
    const sanitizedUrl = url.replace(/[^\w-]/g, '_');
    const filename = `${timestamp}_${sanitizedUrl}_${label}.html`;

    const outputDir = path.join(process.cwd(), 'debug_html');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir);
    }

    const fullPath = path.join(outputDir, filename);
    fs.writeFileSync(fullPath, html);
    console.log(`📝 HTML guardado en: ${fullPath}`);
  } catch (err) {
    console.error('❌ Error al guardar snapshot HTML:', err.message);
  }
};
