import {
    IsOptional,
    IsNumberString,
    IsString,
    IsUUID,
    IsDateString,
    MaxLength,
} from 'class-validator';

export class UpdateBudgetDto {
    @IsOptional()
    @IsString()
    @MaxLength(100)
    name?: string;

    @IsOptional()
    @IsNumberString()
    amount?: string;

    @IsOptional()
    @IsDateString()
    periodStart?: string;

    @IsOptional()
    @IsDateString()
    periodEnd?: string;

    @IsOptional()
    @IsUUID()
    categoryId?: string | null;
}