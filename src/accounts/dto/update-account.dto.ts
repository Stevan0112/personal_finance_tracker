import {
    IsEnum,
    IsOptional,
    IsNumberString,
    IsString,
    IsBoolean,
    MaxLength,
    Length,
} from 'class-validator';

import { AccountType } from '../../common/enums/account-type.enum.js';

export class UpdateAccountDto {
    @IsOptional()
    @IsString()
    @MaxLength(100)
    name?: string;

    @IsOptional()
    @IsEnum(AccountType)
    type?: AccountType;

    @IsOptional()
    @IsNumberString()
    openingBalance?: string;

    @IsOptional()
    @IsString()
    @Length(3, 3)
    currency?: string;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}