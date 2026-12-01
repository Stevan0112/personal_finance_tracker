import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    Patch,
    Delete,
    Query,
    ParseUUIDPipe,
} from '@nestjs/common';

import { AccountsService } from './accounts.service.js';
import { CreateAccountDto } from './dto/create-account.dto.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

@Controller('accounts')
export class AccountsController {
    constructor(private readonly accountsService: AccountsService) {}

    // POST /accounts
    @Post()
    async create(@Body() createAccountDto: CreateAccountDto) {
        return {
            success: true,
            message: 'Account berhasil dibuat',
            data: await this.accountsService.create(createAccountDto),
        };
    }

    // GET /accounts
    @Get()
    async findAll(
        @Query('userId', new ParseUUIDPipe({ optional: true })) userId?: string,
    ) {
        return {
            success: true,
            message: 'Data account berhasil diambil',
            data: await this.accountsService.findAll(userId),
        };
    }

    // GET /accounts/:id/balance
    @Get(':id/balance')
    async getBalance(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Saldo account berhasil dihitung',
            data: await this.accountsService.getBalance(id),
        };
    }

    // GET /accounts/:id
    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Data account berhasil ditemukan',
            data: await this.accountsService.findOne(id),
        };
    }

    // PATCH /accounts/:id
    @Patch(':id')
    async update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateAccountDto: UpdateAccountDto,
    ) {
        return {
            success: true,
            message: 'Account berhasil diperbarui',
            data: await this.accountsService.update(id, updateAccountDto),
        };
    }

    // DELETE /accounts/:id
    @Delete(':id')
    async remove(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Account berhasil dihapus',
            data: await this.accountsService.remove(id),
        };
    }
}
