import { ArrayMinSize, IsArray, IsIn, IsString } from 'class-validator';
import { MODULOS_RESET } from '../dev-reset.operations';

export class DevResetDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  @IsIn([...MODULOS_RESET], { each: true })
  modulos: string[];

  @IsString()
  @IsIn(['confirmar'])
  confirmacion: 'confirmar';
}
