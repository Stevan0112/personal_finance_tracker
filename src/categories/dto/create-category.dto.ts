import {
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
} from 'class-validator';

import { TransactionType } from '../../common/enums/transaction-type.enum.js';

export class CreateCategoryDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @IsEnum(TransactionType)
    type: TransactionType;

    @IsOptional()
    @IsString()
    description?: string;

    @IsUUID()
    userId: string;
}