import {
    IsNotEmpty,
    IsNumberString,
    IsOptional,
    IsString,
    IsUUID,
    IsDateString,
    MaxLength,
} from 'class-validator';

export class CreateBudgetDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @IsNumberString()
    amount: string;

    @IsDateString()
    periodStart: string;

    @IsDateString()
    periodEnd: string;

    @IsUUID()
    userId: string;

    @IsOptional()
    @IsUUID()
    categoryId?: string | null;
}