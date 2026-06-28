import { api } from './api';
import type {
  CajaCobroItem,
  CajaMovimiento,
  CajaPagoItem,
  CajaResumen,
  CreateRepartoLineaPayload,
  RepartoDestino,
  RepartoLinea,
  RepartoResumenSemanal,
} from '../types/caja';

export const cajaService = {
  getResumen(mes: number, anio: number): Promise<CajaResumen> {
    return api.get<CajaResumen>(`/caja/resumen?mes=${mes}&anio=${anio}`);
  },

  getMovimientos(mes: number, anio: number): Promise<CajaMovimiento[]> {
    return api.get<CajaMovimiento[]>(
      `/caja/movimientos?mes=${mes}&anio=${anio}`,
    );
  },

  getPagos(
    mes: number,
    anio: number,
    proveedorId?: string,
  ): Promise<CajaPagoItem[]> {
    const params = new URLSearchParams({
      mes: String(mes),
      anio: String(anio),
    });
    if (proveedorId) {
      params.set('proveedorId', proveedorId);
    }
    return api.get<CajaPagoItem[]>(`/caja/pagos?${params.toString()}`);
  },

  getCobranzas(
    mes: number,
    anio: number,
    clienteId?: string,
  ): Promise<CajaCobroItem[]> {
    const params = new URLSearchParams({
      mes: String(mes),
      anio: String(anio),
    });
    if (clienteId) {
      params.set('clienteId', clienteId);
    }
    return api.get<CajaCobroItem[]>(`/caja/cobranzas?${params.toString()}`);
  },

  getRepartoResumen(anio: number, semana: number): Promise<RepartoResumenSemanal> {
    return api.get<RepartoResumenSemanal>(
      `/caja/reparto/resumen?anio=${anio}&semana=${semana}`,
    );
  },

  getRepartoLineas(
    anio: number,
    semana: number,
    destino: RepartoDestino,
  ): Promise<RepartoLinea[]> {
    return api.get<RepartoLinea[]>(
      `/caja/reparto/lineas?anio=${anio}&semana=${semana}&destino=${destino}`,
    );
  },

  createRepartoLinea(payload: CreateRepartoLineaPayload): Promise<RepartoLinea> {
    return api.post<RepartoLinea>('/caja/reparto/lineas', payload);
  },

  deleteRepartoLinea(id: string): Promise<void> {
    return api.delete(`/caja/reparto/lineas/${id}`);
  },
};
