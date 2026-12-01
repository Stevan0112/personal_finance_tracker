import {
    Injectable,
    NotFoundException,
    BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';

import { Budget } from './entities/budget.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Category } from '../categories/entities/category.entity.js';
import { Transaction } from '../transactions/entities/transaction.entity.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';
import { CreateBudgetDto } from './dto/create-budget.dto.js';
import { UpdateBudgetDto } from './dto/update-budget.dto.js';

interface RealizationAggregateRow {
    total: string | null;
    count: string;
}

@Injectable()
export class BudgetsService {
    constructor(
        @InjectRepository(Budget)
        private readonly budgetsRepository: Repository<Budget>,
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
        @InjectRepository(Category)
        private readonly categoriesRepository: Repository<Category>,
        @InjectRepository(Transaction)
        private readonly transactionsRepository: Repository<Transaction>,
    ) {}

    // Membuat Budget baru
    async create(createBudgetDto: CreateBudgetDto) {
        this.validateAmount(createBudgetDto.amount);

        const periodStart = new Date(createBudgetDto.periodStart);
        const periodEnd = new Date(createBudgetDto.periodEnd);
        this.validatePeriod(periodStart, periodEnd);

        const user = await this.usersRepository.findOne({
            where: { id: createBudgetDto.userId },
        });

        if (!user) {
            throw new NotFoundException('User tidak ditemukan');
        }

        let category: Category | null = null;
        if (createBudgetDto.categoryId) {
            category = await this.categoriesRepository.findOne({
                where: { id: createBudgetDto.categoryId },
                relations: { user: true },
            });

            if (!category) {
                throw new NotFoundException('Category tidak ditemukan');
            }

            if (category.user && category.user.id !== user.id) {
                throw new BadRequestException(
                    'Category bukan milik user tersebut',
                );
            }
        }

        const budget = this.budgetsRepository.create({
            name: createBudgetDto.name,
            amount: createBudgetDto.amount,
            periodStart,
            periodEnd,
            user,
            category,
        });

        const savedBudget = await this.budgetsRepository.save(budget);

        return this.sanitizeBudget(savedBudget);
    }

    // Mengambil semua Budget (opsional filter berdasarkan userId dan categoryId)
    async findAll(userId?: string, categoryId?: string) {
        const where: FindOptionsWhere<Budget> = {};

        if (userId) {
            where.user = { id: userId };
        }
        if (categoryId) {
            where.category = { id: categoryId };
        }

        const budgets = await this.budgetsRepository.find({
            where,
            relations: { user: true, category: true },
            order: { periodStart: 'DESC', createdAt: 'DESC' },
        });

        return budgets.map((budget) => this.sanitizeBudget(budget));
    }

    // Mengambil Budget berdasarkan ID
    async findOne(id: string) {
        const budget = await this.budgetsRepository.findOne({
            where: { id },
            relations: { user: true, category: true },
        });

        if (!budget) {
            throw new NotFoundException('Budget tidak ditemukan');
        }

        return this.sanitizeBudget(budget);
    }

    // Menghitung realisasi seluruh Budget (opsional filter userId dan categoryId)
    async getAllRealizations(userId?: string, categoryId?: string) {
        const where: FindOptionsWhere<Budget> = {};

        if (userId) {
            where.user = { id: userId };
        }
        if (categoryId) {
            where.category = { id: categoryId };
        }

        const budgets = await this.budgetsRepository.find({
            where,
            relations: { user: true, category: true },
            order: { periodStart: 'DESC', createdAt: 'DESC' },
        });

        return Promise.all(
            budgets.map((budget) => this.calculateBudgetRealization(budget)),
        );
    }

    // Menghitung realisasi satu Budget berdasarkan ID dari data transaksi EXPENSE pada periode anggaran
    async getRealization(id: string) {
        const budget = await this.budgetsRepository.findOne({
            where: { id },
            relations: { user: true, category: true },
        });

        if (!budget) {
            throw new NotFoundException('Budget tidak ditemukan');
        }

        return this.calculateBudgetRealization(budget);
    }

    // Memperbarui Budget
    async update(id: string, updateBudgetDto: UpdateBudgetDto) {
        const budget = await this.budgetsRepository.findOne({
            where: { id },
            relations: { user: true, category: true },
        });

        if (!budget) {
            throw new NotFoundException('Budget tidak ditemukan');
        }

        if (updateBudgetDto.amount !== undefined) {
            this.validateAmount(updateBudgetDto.amount);
            budget.amount = updateBudgetDto.amount;
        }

        const effectiveStart =
            updateBudgetDto.periodStart !== undefined
                ? new Date(updateBudgetDto.periodStart)
                : new Date(budget.periodStart);
        const effectiveEnd =
            updateBudgetDto.periodEnd !== undefined
                ? new Date(updateBudgetDto.periodEnd)
                : new Date(budget.periodEnd);

        if (
            updateBudgetDto.periodStart !== undefined ||
            updateBudgetDto.periodEnd !== undefined
        ) {
            this.validatePeriod(effectiveStart, effectiveEnd);
        }

        if (updateBudgetDto.periodStart !== undefined) {
            budget.periodStart = effectiveStart;
        }
        if (updateBudgetDto.periodEnd !== undefined) {
            budget.periodEnd = effectiveEnd;
        }
        if (updateBudgetDto.name !== undefined) {
            budget.name = updateBudgetDto.name;
        }

        if (updateBudgetDto.categoryId !== undefined) {
            if (updateBudgetDto.categoryId === null) {
                budget.category = null;
            } else {
                const category = await this.categoriesRepository.findOne({
                    where: { id: updateBudgetDto.categoryId },
                    relations: { user: true },
                });

                if (!category) {
                    throw new NotFoundException('Category tidak ditemukan');
                }

                if (
                    category.user &&
                    budget.user &&
                    category.user.id !== budget.user.id
                ) {
                    throw new BadRequestException(
                        'Category bukan milik user tersebut',
                    );
                }

                budget.category = category;
            }
        }

        const updatedBudget = await this.budgetsRepository.save(budget);

        return this.sanitizeBudget(updatedBudget);
    }

    // Menghapus Budget
    async remove(id: string) {
        const budget = await this.budgetsRepository.findOne({
            where: { id },
        });

        if (!budget) {
            throw new NotFoundException('Budget tidak ditemukan');
        }

        await this.budgetsRepository.remove(budget);

        return {
            message: 'Budget berhasil dihapus',
        };
    }

    private validateAmount(amount: string) {
        const numericAmount = Number(amount);
        if (Number.isNaN(numericAmount) || numericAmount <= 0) {
            throw new BadRequestException('Amount budget harus lebih dari 0');
        }
    }

    private validatePeriod(periodStart: Date, periodEnd: Date) {
        if (
            Number.isNaN(periodStart.getTime()) ||
            Number.isNaN(periodEnd.getTime())
        ) {
            throw new BadRequestException('Format tanggal periode tidak valid');
        }

        if (periodEnd.getTime() < periodStart.getTime()) {
            throw new BadRequestException(
                'Tanggal akhir periode tidak boleh sebelum tanggal mulai periode',
            );
        }
    }

    private async calculateBudgetRealization(budget: Budget) {
        const startDate = this.toPeriodBoundary(budget.periodStart, false);
        const endDate = this.toPeriodBoundary(budget.periodEnd, true);

        const qb = this.transactionsRepository
            .createQueryBuilder('transaction')
            .leftJoin('transaction.account', 'account')
            .leftJoin('account.user', 'user')
            .leftJoin('transaction.category', 'category')
            .select('COALESCE(SUM(transaction.amount), 0)', 'total')
            .addSelect('COUNT(transaction.id)', 'count')
            .where('user.id = :userId', { userId: budget.user.id })
            .andWhere('transaction.type = :type', {
                type: TransactionType.EXPENSE,
            })
            .andWhere('transaction.transactionDate >= :startDate', {
                startDate,
            })
            .andWhere('transaction.transactionDate <= :endDate', { endDate });

        if (budget.category) {
            qb.andWhere('category.id = :categoryId', {
                categoryId: budget.category.id,
            });
        }

        const raw = await qb.getRawOne<RealizationAggregateRow>();

        const budgetAmount = Number(budget.amount ?? 0);
        const realizedAmount = Number(raw?.total ?? 0);
        const transactionCount = Number(raw?.count ?? 0);
        const remainingAmount = budgetAmount - realizedAmount;
        const percentageUsed =
            budgetAmount > 0
                ? Number(((realizedAmount / budgetAmount) * 100).toFixed(2))
                : 0;
        const isOverBudget = realizedAmount > budgetAmount;

        let status: 'ON_TRACK' | 'WARNING' | 'EXCEEDED' = 'ON_TRACK';
        if (isOverBudget) {
            status = 'EXCEEDED';
        } else if (percentageUsed >= 80) {
            status = 'WARNING';
        }

        return {
            budget: this.sanitizeBudget(budget),
            budgetAmount: budgetAmount.toFixed(2),
            realizedAmount: realizedAmount.toFixed(2),
            remainingAmount: remainingAmount.toFixed(2),
            percentageUsed,
            transactionCount,
            isOverBudget,
            status,
        };
    }

    private toPeriodBoundary(dateValue: Date | string, endOfDay: boolean): Date {
        const isoDate =
            dateValue instanceof Date
                ? dateValue.toISOString().slice(0, 10)
                : String(dateValue).slice(0, 10);

        return new Date(
            `${isoDate}${endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'}`,
        );
    }

    // Menghilangkan password user dari relasi pada response
    private sanitizeBudget(budget: Budget) {
        return {
            id: budget.id,
            name: budget.name,
            amount: budget.amount,
            periodStart: budget.periodStart,
            periodEnd: budget.periodEnd,
            user: budget.user
                ? {
                      id: budget.user.id,
                      name: budget.user.name,
                      email: budget.user.email,
                      createdAt: budget.user.createdAt,
                      updatedAt: budget.user.updatedAt,
                  }
                : undefined,
            category: budget.category
                ? {
                      id: budget.category.id,
                      name: budget.category.name,
                      type: budget.category.type,
                      description: budget.category.description,
                      createdAt: budget.category.createdAt,
                      updatedAt: budget.category.updatedAt,
                  }
                : null,
            createdAt: budget.createdAt,
            updatedAt: budget.updatedAt,
        };
    }
}
