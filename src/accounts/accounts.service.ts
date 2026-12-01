import {
    Injectable,
    NotFoundException,
    ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';

import { Account } from './entities/account.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Transaction } from '../transactions/entities/transaction.entity.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';
import { CreateAccountDto } from './dto/create-account.dto.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

interface TransactionAggregateRow {
    type: TransactionType;
    total: string | null;
    count: string;
}

@Injectable()
export class AccountsService {
    constructor(
        @InjectRepository(Account)
        private readonly accountsRepository: Repository<Account>,
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
        @InjectRepository(Transaction)
        private readonly transactionsRepository: Repository<Transaction>,
    ) {}

    // Membuat Account baru
    async create(createAccountDto: CreateAccountDto) {
        const user = await this.usersRepository.findOne({
            where: { id: createAccountDto.userId },
        });

        if (!user) {
            throw new NotFoundException('User tidak ditemukan');
        }

        const account = this.accountsRepository.create({
            name: createAccountDto.name,
            type: createAccountDto.type,
            openingBalance: createAccountDto.openingBalance,
            currency: createAccountDto.currency,
            user,
        });

        const savedAccount = await this.accountsRepository.save(account);

        return this.sanitizeAccount(savedAccount);
    }

    // Mengambil semua Account (opsional filter berdasarkan userId)
    async findAll(userId?: string) {
        const accounts = await this.accountsRepository.find({
            where: userId ? { user: { id: userId } } : undefined,
            relations: { user: true },
            order: { createdAt: 'DESC' },
        });

        return accounts.map((account) => this.sanitizeAccount(account));
    }

    // Mengambil Account berdasarkan ID
    async findOne(id: string) {
        const account = await this.accountsRepository.findOne({
            where: { id },
            relations: { user: true },
        });

        if (!account) {
            throw new NotFoundException('Account tidak ditemukan');
        }

        return this.sanitizeAccount(account);
    }

    // Menghitung saldo terkini Account (openingBalance + totalIncome - totalExpense)
    async getBalance(id: string) {
        const account = await this.accountsRepository.findOne({
            where: { id },
        });

        if (!account) {
            throw new NotFoundException('Account tidak ditemukan');
        }

        const rows = await this.transactionsRepository
            .createQueryBuilder('transaction')
            .leftJoin('transaction.account', 'account')
            .select('transaction.type', 'type')
            .addSelect('COALESCE(SUM(transaction.amount), 0)', 'total')
            .addSelect('COUNT(transaction.id)', 'count')
            .where('account.id = :accountId', { accountId: id })
            .groupBy('transaction.type')
            .getRawMany<TransactionAggregateRow>();

        let totalIncome = 0;
        let totalExpense = 0;
        let transactionCount = 0;

        for (const row of rows) {
            const total = Number(row.total ?? 0);
            const count = Number(row.count ?? 0);
            transactionCount += count;

            if (row.type === TransactionType.INCOME) {
                totalIncome += total;
            } else if (row.type === TransactionType.EXPENSE) {
                totalExpense += total;
            }
        }

        const openingBalance = Number(account.openingBalance ?? 0);
        const currentBalance = openingBalance + totalIncome - totalExpense;

        return {
            accountId: account.id,
            accountName: account.name,
            type: account.type,
            currency: account.currency,
            isActive: account.isActive,
            openingBalance: openingBalance.toFixed(2),
            totalIncome: totalIncome.toFixed(2),
            totalExpense: totalExpense.toFixed(2),
            currentBalance: currentBalance.toFixed(2),
            transactionCount,
        };
    }

    // Memperbarui Account
    async update(id: string, updateAccountDto: UpdateAccountDto) {
        const account = await this.accountsRepository.findOne({
            where: { id },
            relations: { user: true },
        });

        if (!account) {
            throw new NotFoundException('Account tidak ditemukan');
        }

        if (updateAccountDto.name !== undefined) {
            account.name = updateAccountDto.name;
        }
        if (updateAccountDto.type !== undefined) {
            account.type = updateAccountDto.type;
        }
        if (updateAccountDto.openingBalance !== undefined) {
            account.openingBalance = updateAccountDto.openingBalance;
        }
        if (updateAccountDto.currency !== undefined) {
            account.currency = updateAccountDto.currency;
        }
        if (updateAccountDto.isActive !== undefined) {
            account.isActive = updateAccountDto.isActive;
        }

        const updatedAccount = await this.accountsRepository.save(account);

        return this.sanitizeAccount(updatedAccount);
    }

    // Menghapus Account
    async remove(id: string) {
        const account = await this.accountsRepository.findOne({
            where: { id },
        });

        if (!account) {
            throw new NotFoundException('Account tidak ditemukan');
        }

        try {
            await this.accountsRepository.remove(account);
        } catch (error) {
            if (this.isForeignKeyConstraintError(error)) {
                throw new ConflictException(
                    'Account tidak dapat dihapus karena masih digunakan oleh transaksi',
                );
            }
            throw error;
        }

        return {
            message: 'Account berhasil dihapus',
        };
    }

    // Menghilangkan password user dari relasi pada response
    private sanitizeAccount(account: Account) {
        return {
            id: account.id,
            name: account.name,
            type: account.type,
            openingBalance: account.openingBalance,
            currency: account.currency,
            isActive: account.isActive,
            user: account.user
                ? {
                      id: account.user.id,
                      name: account.user.name,
                      email: account.user.email,
                      createdAt: account.user.createdAt,
                      updatedAt: account.user.updatedAt,
                  }
                : undefined,
            createdAt: account.createdAt,
            updatedAt: account.updatedAt,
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
