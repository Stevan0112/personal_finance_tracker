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
    ParseEnumPipe,
} from '@nestjs/common';

import { TransactionsService } from './transactions.service.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';
import { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { UpdateTransactionDto } from './dto/update-transaction.dto.js';

@Controller('transactions')
export class TransactionsController {
    constructor(private readonly transactionsService: TransactionsService) {}

    // POST /transactions
    @Post()
    async create(@Body() createTransactionDto: CreateTransactionDto) {
        return {
            success: true,
            message: 'Transaction berhasil dibuat',
            data: await this.transactionsService.create(createTransactionDto),
        };
    }

    // GET /transactions
    @Get()
    async findAll(
        @Query('accountId', new ParseUUIDPipe({ optional: true }))
        accountId?: string,
        @Query('categoryId', new ParseUUIDPipe({ optional: true }))
        categoryId?: string,
        @Query('type', new ParseEnumPipe(TransactionType, { optional: true }))
        type?: TransactionType,
    ) {
        return {
            success: true,
            message: 'Data transaction berhasil diambil',
            data: await this.transactionsService.findAll(
                accountId,
                categoryId,
                type,
            ),
        };
    }

    // GET /transactions/summary
    @Get('summary')
    async getSummary(
        @Query('userId', new ParseUUIDPipe({ optional: true })) userId?: string,
        @Query('accountId', new ParseUUIDPipe({ optional: true }))
        accountId?: string,
        @Query('categoryId', new ParseUUIDPipe({ optional: true }))
        categoryId?: string,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
    ) {
        return {
            success: true,
            message: 'Ringkasan transaksi berhasil diambil',
            data: await this.transactionsService.getSummary({
                userId,
                accountId,
                categoryId,
                startDate,
                endDate,
            }),
        };
    }

    // GET /transactions/:id
    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Data transaction berhasil ditemukan',
            data: await this.transactionsService.findOne(id),
        };
    }

    // PATCH /transactions/:id
    @Patch(':id')
    async update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateTransactionDto: UpdateTransactionDto,
    ) {
        return {
            success: true,
            message: 'Transaction berhasil diperbarui',
            data: await this.transactionsService.update(
                id,
                updateTransactionDto,
            ),
        };
    }

    // DELETE /transactions/:id
    @Delete(':id')
    async remove(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Transaction berhasil dihapus',
            data: await this.transactionsService.remove(id),
        };
    }
}
