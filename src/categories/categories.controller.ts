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

import { CategoriesService } from './categories.service.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@Controller('categories')
export class CategoriesController {
    constructor(private readonly categoriesService: CategoriesService) {}

    // POST /categories
    @Post()
    async create(@Body() createCategoryDto: CreateCategoryDto) {
        return {
            success: true,
            message: 'Category berhasil dibuat',
            data: await this.categoriesService.create(createCategoryDto),
        };
    }

    // GET /categories
    @Get()
    async findAll(
        @Query('userId', new ParseUUIDPipe({ optional: true })) userId?: string,
        @Query('type', new ParseEnumPipe(TransactionType, { optional: true }))
        type?: TransactionType,
    ) {
        return {
            success: true,
            message: 'Data category berhasil diambil',
            data: await this.categoriesService.findAll(userId, type),
        };
    }

    // GET /categories/:id
    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Data category berhasil ditemukan',
            data: await this.categoriesService.findOne(id),
        };
    }

    // PATCH /categories/:id
    @Patch(':id')
    async update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateCategoryDto: UpdateCategoryDto,
    ) {
        return {
            success: true,
            message: 'Category berhasil diperbarui',
            data: await this.categoriesService.update(id, updateCategoryDto),
        };
    }

    // DELETE /categories/:id
    @Delete(':id')
    async remove(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Category berhasil dihapus',
            data: await this.categoriesService.remove(id),
        };
    }
}
