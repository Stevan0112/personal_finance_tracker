import {
    IsEnum,
    IsNotEmpty,
    IsNumberString,
    IsOptional,
    IsString,
    IsUUID,
    Length,
    MaxLength,
} from 'class-validator';

import { AccountType } from '../../common/enums/account-type.enum.js';

export class CreateAccountDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @IsEnum(AccountType)
    type: AccountType;

    @IsOptional()
    @IsNumberString()
    openingBalance?: string;

    @IsOptional()
    @IsString()
    @Length(3, 3)
    currency?: string;

    @IsUUID()
    userId: string;
}