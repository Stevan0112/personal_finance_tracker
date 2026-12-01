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

import { BudgetsService } from './budgets.service.js';
import { CreateBudgetDto } from './dto/create-budget.dto.js';
import { UpdateBudgetDto } from './dto/update-budget.dto.js';

@Controller('budgets')
export class BudgetsController {
    constructor(private readonly budgetsService: BudgetsService) {}

    // POST /budgets
    @Post()
    async create(@Body() createBudgetDto: CreateBudgetDto) {
        return {
            success: true,
            message: 'Budget berhasil dibuat',
            data: await this.budgetsService.create(createBudgetDto),
        };
    }

    // GET /budgets
    @Get()
    async findAll(
        @Query('userId', new ParseUUIDPipe({ optional: true })) userId?: string,
        @Query('categoryId', new ParseUUIDPipe({ optional: true }))
        categoryId?: string,
    ) {
        return {
            success: true,
            message: 'Data budget berhasil diambil',
            data: await this.budgetsService.findAll(userId, categoryId),
        };
    }

    // GET /budgets/realization
    @Get('realization')
    async getAllRealizations(
        @Query('userId', new ParseUUIDPipe({ optional: true })) userId?: string,
        @Query('categoryId', new ParseUUIDPipe({ optional: true }))
        categoryId?: string,
    ) {
        return {
            success: true,
            message: 'Realisasi budget berhasil dihitung',
            data: await this.budgetsService.getAllRealizations(
                userId,
                categoryId,
            ),
        };
    }

    // GET /budgets/:id/realization
    @Get(':id/realization')
    async getRealization(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Realisasi budget berhasil dihitung',
            data: await this.budgetsService.getRealization(id),
        };
    }

    // GET /budgets/:id
    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Data budget berhasil ditemukan',
            data: await this.budgetsService.findOne(id),
        };
    }

    // PATCH /budgets/:id
    @Patch(':id')
    async update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateBudgetDto: UpdateBudgetDto,
    ) {
        return {
            success: true,
            message: 'Budget berhasil diperbarui',
            data: await this.budgetsService.update(id, updateBudgetDto),
        };
    }

    // DELETE /budgets/:id
    @Delete(':id')
    async remove(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Budget berhasil dihapus',
            data: await this.budgetsService.remove(id),
        };
    }
}
