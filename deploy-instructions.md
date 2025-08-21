# Instrucciones de Despliegue en Vercel

Dado que no se puede instalar Vercel CLI en este entorno, sigue estos pasos para desplegar manualmente:

## Opción 1: Despliegue desde GitHub

1. **Sube el código a GitHub:**
   ```bash
   git add .
   git commit -m "Fix: Removed large files for Vercel deployment"
   git push origin main
   ```

2. **Conecta con Vercel:**
   - Ve a [vercel.com](https://vercel.com)
   - Inicia sesión con tu cuenta
   - Haz clic en "New Project"
   - Importa tu repositorio de GitHub
   - Vercel detectará automáticamente que es un proyecto Vite

3. **Configuración automática:**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

## Opción 2: Despliegue con Drag & Drop

1. **Construye el proyecto localmente:**
   ```bash
   npm run build
   ```

2. **Sube la carpeta dist:**
   - Ve a [vercel.com/new](https://vercel.com/new)
   - Arrastra la carpeta `dist` generada
   - Vercel desplegará automáticamente

## Variables de Entorno Necesarias

Asegúrate de configurar estas variables en Vercel:

```
VITE_SUPABASE_URL=tu_supabase_url
VITE_SUPABASE_ANON_KEY=tu_supabase_anon_key
VITE_OPENAI_API_KEY=tu_openai_api_key
VITE_HUGGINGFACE_API_KEY=tu_huggingface_api_key
VITE_QDRANT_URL=tu_qdrant_url
VITE_QDRANT_API_KEY=tu_qdrant_api_key
```

## Archivos Importantes

- ✅ `vercel.json` - Configuración de rutas
- ✅ `.vercelignore` - Archivos excluidos del despliegue
- ✅ Directorio `node-v22.3.0-darwin-x64` eliminado
- ✅ Archivos grandes removidos

## Estado del Proyecto

- ✅ Errores de TypeScript corregidos
- ✅ Dependencias instaladas
- ✅ Aplicación funcionando localmente
- ✅ Archivos grandes removidos para Vercel
- ✅ `.vercelignore` actualizado

El proyecto está listo para desplegar siguiendo cualquiera de las opciones anteriores.