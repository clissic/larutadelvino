export interface DevDocumentoDef {
  slug: string;
  titulo: string;
  descripcion: string;
  relativePath: string;
}

export const DEV_DOCUMENTOS: DevDocumentoDef[] = [
  {
    slug: 'readme',
    titulo: 'README',
    descripcion: 'Visión general del proyecto, stack y configuración',
    relativePath: 'README.md',
  },
  {
    slug: 'business-rules',
    titulo: 'Reglas de negocio',
    descripcion: 'Reglas operativas, módulos y registro de actividad',
    relativePath: 'docs/business-rules.md',
  },
];

export const DEV_DOCUMENTO_SLUGS = new Set(
  DEV_DOCUMENTOS.map((doc) => doc.slug),
);
