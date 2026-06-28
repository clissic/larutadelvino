import { api } from './api';

export interface AppConfig {
  impuestosIva: number;
}

export const configService = {
  get(): Promise<AppConfig> {
    return api.get<AppConfig>('/config');
  },
};
