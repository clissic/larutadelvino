import { useCallback, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ApiError } from '../../services/api';
import { documentacionService } from '../../services/documentacion.service';
import type { DocumentoDetalle, DocumentoResumen } from '../../types/documentacion';
import './documentacion-tab.css';

function formatActualizadoEn(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat('es-UY', {
    timeZone: 'America/Montevideo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function DocumentacionTab() {
  const [documentos, setDocumentos] = useState<DocumentoResumen[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [documento, setDocumento] = useState<DocumentoDetalle | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocumento = useCallback(async (slug: string) => {
    setContentLoading(true);
    setError(null);

    try {
      const detalle = await documentacionService.get(slug);
      setDocumento(detalle);
      setSelectedSlug(slug);
    } catch (err) {
      setDocumento(null);
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cargar el documento',
      );
    } finally {
      setContentLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadList() {
      setListLoading(true);
      setError(null);

      try {
        const items = await documentacionService.list();
        if (cancelled) {
          return;
        }

        setDocumentos(items);
        if (items.length > 0) {
          await loadDocumento(items[0].slug);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'No se pudo cargar la documentación',
          );
        }
      } finally {
        if (!cancelled) {
          setListLoading(false);
        }
      }
    }

    void loadList();

    return () => {
      cancelled = true;
    };
  }, [loadDocumento]);

  const actualizadoLabel = formatActualizadoEn(documento?.actualizadoEn ?? null);

  return (
    <div className="row g-4">
      <div className="col-lg-3">
        <div className="card border-0 shadow-sm h-100">
          <div className="card-body">
            <h2 className="h6 text-uppercase text-muted mb-3">Documentos</h2>

            {listLoading ? (
              <div className="text-muted small">Cargando lista...</div>
            ) : documentos.length === 0 ? (
              <div className="text-muted small">
                No hay documentación disponible.
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {documentos.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    className={`list-group-item list-group-item-action border-0 rounded mb-1 ${
                      selectedSlug === item.slug ? 'active' : ''
                    }`}
                    onClick={() => void loadDocumento(item.slug)}
                    disabled={contentLoading && selectedSlug === item.slug}
                  >
                    <div className="fw-semibold">{item.titulo}</div>
                    <div
                      className={`small ${
                        selectedSlug === item.slug
                          ? 'text-white-50'
                          : 'text-muted'
                      }`}
                    >
                      {item.descripcion}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="col-lg-9">
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            {error ? (
              <div className="alert alert-danger mb-0" role="alert">
                {error}
              </div>
            ) : contentLoading && !documento ? (
              <div className="text-muted">Cargando documento...</div>
            ) : documento ? (
              <>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <h2 className="h4 mb-1">{documento.titulo}</h2>
                    <p className="text-muted mb-0">{documento.descripcion}</p>
                  </div>
                  {actualizadoLabel ? (
                    <span className="badge text-bg-light border">
                      Actualizado: {actualizadoLabel}
                    </span>
                  ) : null}
                </div>

                <div className="markdown-doc markdown-doc-viewport">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {documento.contenido}
                  </ReactMarkdown>
                </div>
              </>
            ) : (
              <div className="text-muted">
                Seleccioná un documento para leerlo.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
