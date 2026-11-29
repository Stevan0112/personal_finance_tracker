import {
    IsEnum,
    IsOptional,
    IsNumberString,
    IsString,
    IsUUID,
    IsDateString,
} from 'class-validator';

import { TransactionType } from '../../common/enums/transaction-type.enum.js';

export class UpdateTransactionDto {
    @IsOptional()
    @IsUUID()
    accountId?: string;

    @IsOptional()
    @IsUUID()
    categoryId?: string;

    @IsOptional()
    @IsEnum(TransactionType)
    type?: TransactionType;

    @IsOptional()
    @IsNumberString()
    amount?: string;

    @IsOptional()
    @IsDateString()
    transactionDate?: string;

    @IsOptional()
    @IsString()
    description?: string;
}