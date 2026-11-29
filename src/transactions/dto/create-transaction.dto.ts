import {
    IsEnum,
    IsNotEmpty,
    IsNumberString,
    IsOptional,
    IsString,
    IsUUID,
    IsDateString,
} from 'class-validator';

import { TransactionType } from '../../common/enums/transaction-type.enum.js';

export class CreateTransactionDto {
    @IsUUID()
    accountId: string;

    @IsUUID()
    categoryId: string;

    @IsEnum(TransactionType)
    type: TransactionType;

    @IsNumberString()
    amount: string;

    @IsDateString()
    transactionDate: string;

    @IsOptional()
    @IsString()
    description?: string;
}