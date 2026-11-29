import {
    IsEmail,
    IsOptional,
    IsString,
    MinLength,
    MaxLength,
} from 'class-validator';

export class UpdateUserDto {
    @IsOptional()
    @IsString()
    @MaxLength(100)
    name?: string;

    @IsOptional()
    @IsEmail()
    @MaxLength(150)
    email?: string;

    @IsOptional()
    @IsString()
    @MinLength(8)
    @MaxLength(100)
    password?: string;
}