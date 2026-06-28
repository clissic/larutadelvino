import { useEffect, useState } from 'react';
import { getImpuestosIva } from '../utils/impuestos';
import { configService } from '../services/config.service';

export function useImpuestosIva(): number {
  const [iva, setIva] = useState(getImpuestosIva());

  useEffect(() => {
    let cancelled = false;

    configService
      .get()
      .then((config) => {
        if (!cancelled) {
          setIva(config.impuestosIva);
        }
      })
      .catch(() => {
        // Mantiene el valor de VITE_IMPUESTOS_IVA o el default.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return iva;
}
