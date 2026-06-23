import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      status: 'ok',
      service: 'la-ruta-del-vino-api',
      timestamp: new Date().toISOString(),
    };
  }
}
