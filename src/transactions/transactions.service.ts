import {
    Injectable,
    NotFoundException,
    BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';

import { Transaction } from './entities/transaction.entity.js';
import { Account } from '../accounts/entities/account.entity.js';
import { Category } from '../categories/entities/category.entity.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';
import { CreateTransactionDto } from './dto/create-transaction.dto.js';
import { UpdateTransactionDto } from './dto/update-transaction.dto.js';

export interface TransactionSummaryFilters {
    userId?: string;
    accountId?: string;
    categoryId?: string;
    startDate?: string;
    endDate?: string;
}

interface TransactionSummaryRow {
    type: TransactionType;
    total: string | null;
    count: string;
}

@Injectable()
export class TransactionsService {
    constructor(
        @InjectRepository(Transaction)
        private readonly transactionsRepository: Repository<Transaction>,
        @InjectRepository(Account)
        private readonly accountsRepository: Repository<Account>,
        @InjectRepository(Category)
        private readonly categoriesRepository: Repository<Category>,
    ) {}

    // Membuat Transaction baru
    async create(createTransactionDto: CreateTransactionDto) {
        this.validateAmount(createTransactionDto.amount);

        const transactionDate = new Date(createTransactionDto.transactionDate);
        this.validateDate(transactionDate);

        const account = await this.accountsRepository.findOne({
            where: { id: createTransactionDto.accountId },
            relations: { user: true },
        });

        if (!account) {
            throw new NotFoundException('Account tidak ditemukan');
        }

        if (!account.isActive) {
            throw new BadRequestException('Account tidak aktif');
        }

        const category = await this.categoriesRepository.findOne({
            where: { id: createTransactionDto.categoryId },
            relations: { user: true },
        });

        if (!category) {
            throw new NotFoundException('Category tidak ditemukan');
        }

        if (
            account.user &&
            category.user &&
            account.user.id !== category.user.id
        ) {
            throw new BadRequestException(
                'Account dan Category harus milik user yang sama',
            );
        }

        if (createTransactionDto.type !== category.type) {
            throw new BadRequestException(
                'Tipe transaksi harus sesuai dengan tipe category',
            );
        }

        const transaction = this.transactionsRepository.create({
            account,
            category,
            type: createTransactionDto.type,
            amount: createTransactionDto.amount,
            transactionDate,
            description: createTransactionDto.description,
        });

        const savedTransaction =
            await this.transactionsRepository.save(transaction);

        return this.sanitizeTransaction(savedTransaction);
    }

    // Mengambil semua Transaction (opsional filter berdasarkan accountId, categoryId, type)
    async findAll(
        accountId?: string,
        categoryId?: string,
        type?: TransactionType,
    ) {
        const where: FindOptionsWhere<Transaction> = {};

        if (accountId) {
            where.account = { id: accountId };
        }
        if (categoryId) {
            where.category = { id: categoryId };
        }
        if (type) {
            where.type = type;
        }

        const transactions = await this.transactionsRepository.find({
            where,
            relations: { account: true, category: true },
            order: { transactionDate: 'DESC', createdAt: 'DESC' },
        });

        return transactions.map((transaction) =>
            this.sanitizeTransaction(transaction),
        );
    }

    // Menampilkan ringkasan transaksi (total pemasukan, pengeluaran, net, jumlah transaksi)
    async getSummary(filters: TransactionSummaryFilters = {}) {
        const start = filters.startDate
            ? this.parseFilterDate(filters.startDate, false)
            : undefined;
        const end = filters.endDate
            ? this.parseFilterDate(filters.endDate, true)
            : undefined;

        if (start && end && end.getTime() < start.getTime()) {
            throw new BadRequestException(
                'Tanggal akhir tidak boleh sebelum tanggal mulai',
            );
        }

        const qb = this.transactionsRepository
            .createQueryBuilder('transaction')
            .leftJoin('transaction.account', 'account')
            .leftJoin('account.user', 'user')
            .leftJoin('transaction.category', 'category')
            .select('transaction.type', 'type')
            .addSelect('COALESCE(SUM(transaction.amount), 0)', 'total')
            .addSelect('COUNT(transaction.id)', 'count')
            .groupBy('transaction.type');

        if (filters.userId) {
            qb.andWhere('user.id = :userId', { userId: filters.userId });
        }
        if (filters.accountId) {
            qb.andWhere('account.id = :accountId', {
                accountId: filters.accountId,
            });
        }
        if (filters.categoryId) {
            qb.andWhere('category.id = :categoryId', {
                categoryId: filters.categoryId,
            });
        }
        if (start) {
            qb.andWhere('transaction.transactionDate >= :startDate', {
                startDate: start,
            });
        }
        if (end) {
            qb.andWhere('transaction.transactionDate <= :endDate', {
                endDate: end,
            });
        }

        const rows = await qb.getRawMany<TransactionSummaryRow>();

        let totalIncome = 0;
        let totalExpense = 0;
        let incomeCount = 0;
        let expenseCount = 0;

        for (const row of rows) {
            const total = Number(row.total ?? 0);
            const count = Number(row.count ?? 0);

            if (row.type === TransactionType.INCOME) {
                totalIncome += total;
                incomeCount += count;
            } else if (row.type === TransactionType.EXPENSE) {
                totalExpense += total;
                expenseCount += count;
            }
        }

        const netBalance = totalIncome - totalExpense;

        return {
            totalIncome: totalIncome.toFixed(2),
            totalExpense: totalExpense.toFixed(2),
            netBalance: netBalance.toFixed(2),
            totalTransactions: incomeCount + expenseCount,
            incomeCount,
            expenseCount,
            filters: {
                userId: filters.userId ?? null,
                accountId: filters.accountId ?? null,
                categoryId: filters.categoryId ?? null,
                startDate: filters.startDate ?? null,
                endDate: filters.endDate ?? null,
            },
        };
    }

    // Mengambil Transaction berdasarkan ID
    async findOne(id: string) {
        const transaction = await this.transactionsRepository.findOne({
            where: { id },
            relations: { account: true, category: true },
        });

        if (!transaction) {
            throw new NotFoundException('Transaction tidak ditemukan');
        }

        return this.sanitizeTransaction(transaction);
    }

    // Memperbarui Transaction
    async update(id: string, updateTransactionDto: UpdateTransactionDto) {
        const transaction = await this.transactionsRepository.findOne({
            where: { id },
            relations: {
                account: { user: true },
                category: { user: true },
            },
        });

        if (!transaction) {
            throw new NotFoundException('Transaction tidak ditemukan');
        }

        let effectiveAccount = transaction.account;
        let effectiveCategory = transaction.category;

        if (updateTransactionDto.accountId !== undefined) {
            const account = await this.accountsRepository.findOne({
                where: { id: updateTransactionDto.accountId },
                relations: { user: true },
            });

            if (!account) {
                throw new NotFoundException('Account tidak ditemukan');
            }

            if (!account.isActive) {
                throw new BadRequestException('Account tidak aktif');
            }

            effectiveAccount = account;
        }

        if (updateTransactionDto.categoryId !== undefined) {
            const category = await this.categoriesRepository.findOne({
                where: { id: updateTransactionDto.categoryId },
                relations: { user: true },
            });

            if (!category) {
                throw new NotFoundException('Category tidak ditemukan');
            }

            effectiveCategory = category;
        }

        if (
            effectiveAccount?.user &&
            effectiveCategory?.user &&
            effectiveAccount.user.id !== effectiveCategory.user.id
        ) {
            throw new BadRequestException(
                'Account dan Category harus milik user yang sama',
            );
        }

        const effectiveType = updateTransactionDto.type ?? transaction.type;
        if (effectiveCategory && effectiveType !== effectiveCategory.type) {
            throw new BadRequestException(
                'Tipe transaksi harus sesuai dengan tipe category',
            );
        }

        if (updateTransactionDto.amount !== undefined) {
            this.validateAmount(updateTransactionDto.amount);
            transaction.amount = updateTransactionDto.amount;
        }

        if (updateTransactionDto.transactionDate !== undefined) {
            const transactionDate = new Date(
                updateTransactionDto.transactionDate,
            );
            this.validateDate(transactionDate);
            transaction.transactionDate = transactionDate;
        }

        if (updateTransactionDto.description !== undefined) {
            transaction.description = updateTransactionDto.description;
        }

        transaction.account = effectiveAccount;
        transaction.category = effectiveCategory;
        transaction.type = effectiveType;

        const updatedTransaction =
            await this.transactionsRepository.save(transaction);

        return this.sanitizeTransaction(updatedTransaction);
    }

    // Menghapus Transaction
    async remove(id: string) {
        const transaction = await this.transactionsRepository.findOne({
            where: { id },
        });

        if (!transaction) {
            throw new NotFoundException('Transaction tidak ditemukan');
        }

        await this.transactionsRepository.remove(transaction);

        return {
            message: 'Transaction berhasil dihapus',
        };
    }

    private validateAmount(amount: string) {
        const numericAmount = Number(amount);
        if (Number.isNaN(numericAmount) || numericAmount <= 0) {
            throw new BadRequestException(
                'Amount transaksi harus lebih dari 0',
            );
        }
    }

    private validateDate(date: Date) {
        if (Number.isNaN(date.getTime())) {
            throw new BadRequestException(
                'Format tanggal transaksi tidak valid',
            );
        }
    }

    private parseFilterDate(dateString: string, endOfDay: boolean): Date {
        const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateString);
        const normalized = isDateOnly
            ? `${dateString}${endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'}`
            : dateString;
        const parsed = new Date(normalized);

        if (Number.isNaN(parsed.getTime())) {
            throw new BadRequestException('Format tanggal filter tidak valid');
        }

        return parsed;
    }

    // Mengembalikan response transaksi yang bersih tanpa menyertakan password user
    private sanitizeTransaction(transaction: Transaction) {
        return {
            id: transaction.id,
            type: transaction.type,
            amount: transaction.amount,
            transactionDate: transaction.transactionDate,
            description: transaction.description,
            account: transaction.account
                ? {
                      id: transaction.account.id,
                      name: transaction.account.name,
                      type: transaction.account.type,
                      openingBalance: transaction.account.openingBalance,
                      currency: transaction.account.currency,
                      isActive: transaction.account.isActive,
                      createdAt: transaction.account.createdAt,
                      updatedAt: transaction.account.updatedAt,
                  }
                : undefined,
            category: transaction.category
                ? {
                      id: transaction.category.id,
                      name: transaction.category.name,
                      type: transaction.category.type,
                      description: transaction.category.description,
                      createdAt: transaction.category.createdAt,
                      updatedAt: transaction.category.updatedAt,
                  }
                : undefined,
            createdAt: transaction.createdAt,
            updatedAt: transaction.updatedAt,
        };
    }
}
