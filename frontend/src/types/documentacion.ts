export interface DocumentoResumen {
  slug: string;
  titulo: string;
  descripcion: string;
}

export interface DocumentoDetalle extends DocumentoResumen {
  contenido: string;
  actualizadoEn: string | null;
}
