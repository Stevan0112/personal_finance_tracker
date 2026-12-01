import {
    Injectable,
    NotFoundException,
    ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, QueryFailedError, Repository } from 'typeorm';

import { Category } from './entities/category.entity.js';
import { User } from '../users/entities/user.entity.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
    constructor(
        @InjectRepository(Category)
        private readonly categoriesRepository: Repository<Category>,
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
    ) {}

    // Membuat Category baru
    async create(createCategoryDto: CreateCategoryDto) {
        const user = await this.usersRepository.findOne({
            where: { id: createCategoryDto.userId },
        });

        if (!user) {
            throw new NotFoundException('User tidak ditemukan');
        }

        const category = this.categoriesRepository.create({
            name: createCategoryDto.name,
            type: createCategoryDto.type,
            description: createCategoryDto.description,
            user,
        });

        const savedCategory = await this.categoriesRepository.save(category);

        return this.sanitizeCategory(savedCategory);
    }

    // Mengambil semua Category (opsional filter berdasarkan userId dan type)
    async findAll(userId?: string, type?: TransactionType) {
        const where: FindOptionsWhere<Category> = {};

        if (userId) {
            where.user = { id: userId };
        }
        if (type) {
            where.type = type;
        }

        const categories = await this.categoriesRepository.find({
            where,
            relations: { user: true },
            order: { createdAt: 'DESC' },
        });

        return categories.map((category) => this.sanitizeCategory(category));
    }

    // Mengambil Category berdasarkan ID
    async findOne(id: string) {
        const category = await this.categoriesRepository.findOne({
            where: { id },
            relations: { user: true },
        });

        if (!category) {
            throw new NotFoundException('Category tidak ditemukan');
        }

        return this.sanitizeCategory(category);
    }

    // Memperbarui Category
    async update(id: string, updateCategoryDto: UpdateCategoryDto) {
        const category = await this.categoriesRepository.findOne({
            where: { id },
            relations: { user: true },
        });

        if (!category) {
            throw new NotFoundException('Category tidak ditemukan');
        }

        if (updateCategoryDto.name !== undefined) {
            category.name = updateCategoryDto.name;
        }
        if (updateCategoryDto.type !== undefined) {
            category.type = updateCategoryDto.type;
        }
        if (updateCategoryDto.description !== undefined) {
            category.description = updateCategoryDto.description;
        }

        const updatedCategory = await this.categoriesRepository.save(category);

        return this.sanitizeCategory(updatedCategory);
    }

    // Menghapus Category
    async remove(id: string) {
        const category = await this.categoriesRepository.findOne({
            where: { id },
        });

        if (!category) {
            throw new NotFoundException('Category tidak ditemukan');
        }

        try {
            await this.categoriesRepository.remove(category);
        } catch (error) {
            if (this.isForeignKeyConstraintError(error)) {
                throw new ConflictException(
                    'Category tidak dapat dihapus karena masih digunakan oleh transaksi atau budget',
                );
            }
            throw error;
        }

        return {
            message: 'Category berhasil dihapus',
        };
    }

    // Menghilangkan password user dari relasi pada response
    private sanitizeCategory(category: Category) {
        return {
            id: category.id,
            name: category.name,
            type: category.type,
            description: category.description,
            user: category.user
                ? {
                      id: category.user.id,
                      name: category.user.name,
                      email: category.user.email,
                      createdAt: category.user.createdAt,
                      updatedAt: category.user.updatedAt,
                  }
                : undefined,
            createdAt: category.createdAt,
            updatedAt: category.updatedAt,
        };
    }

    private isForeignKeyConstraintError(error: unknown): boolean {
        if (!(error instanceof QueryFailedError)) {
            return false;
        }
        const driverError = error.driverError as { code?: string } | undefined;
        return driverError?.code === '23503';
    }
}
