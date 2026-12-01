import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { vi } from 'vitest';

import { TransactionsService } from './transactions.service.js';
import { TransactionsController } from './transactions.controller.js';
import { Transaction } from './entities/transaction.entity.js';
import { Account } from '../accounts/entities/account.entity.js';
import { Category } from '../categories/entities/category.entity.js';
import { User } from '../users/entities/user.entity.js';
import { AccountType } from '../common/enums/account-type.enum.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';

describe('TransactionsModule', () => {
    let service: TransactionsService;
    let controller: TransactionsController;

    const mockUser = {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Budi',
        email: 'budi@example.com',
        password: 'hashed-secret-password',
        createdAt: new Date(),
        updatedAt: new Date(),
    } as User;

    const otherUser = {
        id: '99999999-9999-4999-8999-999999999999',
        name: 'Ani',
        email: 'ani@example.com',
        password: 'hashed-secret-password',
        createdAt: new Date(),
        updatedAt: new Date(),
    } as User;

    const mockAccount = {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'BCA Utama',
        type: AccountType.BANK,
        openingBalance: '1000000.00',
        currency: 'IDR',
        isActive: true,
        user: mockUser,
        createdAt: new Date(),
        updatedAt: new Date(),
    } as Account;

    const mockCategory = {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Makanan',
        type: TransactionType.EXPENSE,
        description: 'Makan harian',
        user: mockUser,
        createdAt: new Date(),
        updatedAt: new Date(),
    } as Category;

    const mockTransaction = {
        id: '55555555-5555-4555-8555-555555555555',
        account: mockAccount,
        category: mockCategory,
        type: TransactionType.EXPENSE,
        amount: '50000.00',
        transactionDate: new Date('2026-12-01T10:00:00.000Z'),
        description: 'Makan siang',
        createdAt: new Date(),
        updatedAt: new Date(),
    } as Transaction;

    const mockQueryBuilder = {
        leftJoin: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        addSelect: vi.fn().mockReturnThis(),
        groupBy: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        getRawMany: vi.fn(),
    };

    const transactionsRepo = {
        create: vi.fn(),
        save: vi.fn(),
        find: vi.fn(),
        findOne: vi.fn(),
        remove: vi.fn(),
        createQueryBuilder: vi.fn(() => mockQueryBuilder),
    };

    const accountsRepo = {
        findOne: vi.fn(),
    };

    const categoriesRepo = {
        findOne: vi.fn(),
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [TransactionsController],
            providers: [
                TransactionsService,
                {
                    provide: getRepositoryToken(Transaction),
                    useValue: transactionsRepo,
                },
                {
                    provide: getRepositoryToken(Account),
                    useValue: accountsRepo,
                },
                {
                    provide: getRepositoryToken(Category),
                    useValue: categoriesRepo,
                },
            ],
        }).compile();

        service = module.get<TransactionsService>(TransactionsService);
        controller = module.get<TransactionsController>(TransactionsController);
    });

    it('should create a transaction successfully', async () => {
        accountsRepo.findOne.mockResolvedValue(mockAccount);
        categoriesRepo.findOne.mockResolvedValue(mockCategory);
        transactionsRepo.create.mockReturnValue(mockTransaction);
        transactionsRepo.save.mockResolvedValue(mockTransaction);

        const result = await controller.create({
            accountId: mockAccount.id,
            categoryId: mockCategory.id,
            type: TransactionType.EXPENSE,
            amount: '50000.00',
            transactionDate: '2026-12-01T10:00:00.000Z',
            description: 'Makan siang',
        });

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(mockTransaction.id);
        expect(result.data.account?.id).toBe(mockAccount.id);
        expect(result.data.category?.id).toBe(mockCategory.id);
    });

    it('should return transaction summary with income, expense, and net balance', async () => {
        mockQueryBuilder.getRawMany.mockResolvedValue([
            { type: TransactionType.INCOME, total: '5000000.00', count: '1' },
            { type: TransactionType.EXPENSE, total: '1250000.00', count: '5' },
        ]);

        const result = await controller.getSummary(
            mockUser.id,
            undefined,
            undefined,
            '2026-12-01',
            '2026-12-31',
        );

        expect(result.success).toBe(true);
        expect(result.data.totalIncome).toBe('5000000.00');
        expect(result.data.totalExpense).toBe('1250000.00');
        expect(result.data.netBalance).toBe('3750000.00');
        expect(result.data.totalTransactions).toBe(6);
        expect(result.data.incomeCount).toBe(1);
        expect(result.data.expenseCount).toBe(5);
    });

    it('should reject summary when endDate is before startDate', async () => {
        await expect(
            service.getSummary({
                startDate: '2026-12-31',
                endDate: '2026-12-01',
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('should reject transaction when type does not match category type', async () => {
        accountsRepo.findOne.mockResolvedValue(mockAccount);
        categoriesRepo.findOne.mockResolvedValue(mockCategory);

        await expect(
            service.create({
                accountId: mockAccount.id,
                categoryId: mockCategory.id,
                type: TransactionType.INCOME,
                amount: '50000.00',
                transactionDate: '2026-12-01T10:00:00.000Z',
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('should reject transaction when account is inactive', async () => {
        accountsRepo.findOne.mockResolvedValue(
            Object.assign(new Account(), mockAccount, { isActive: false }),
        );

        await expect(
            service.create({
                accountId: mockAccount.id,
                categoryId: mockCategory.id,
                type: TransactionType.EXPENSE,
                amount: '50000.00',
                transactionDate: '2026-12-01T10:00:00.000Z',
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('should reject transaction when account and category belong to different users', async () => {
        accountsRepo.findOne.mockResolvedValue(mockAccount);
        categoriesRepo.findOne.mockResolvedValue(
            Object.assign(new Category(), mockCategory, { user: otherUser }),
        );

        await expect(
            service.create({
                accountId: mockAccount.id,
                categoryId: mockCategory.id,
                type: TransactionType.EXPENSE,
                amount: '50000.00',
                transactionDate: '2026-12-01T10:00:00.000Z',
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('should reject transaction when amount is <= 0', async () => {
        await expect(
            service.create({
                accountId: mockAccount.id,
                categoryId: mockCategory.id,
                type: TransactionType.EXPENSE,
                amount: '-1000',
                transactionDate: '2026-12-01T10:00:00.000Z',
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('should update transaction amount and description', async () => {
        const txCopy = Object.assign(new Transaction(), mockTransaction);
        transactionsRepo.findOne.mockResolvedValue(txCopy);
        transactionsRepo.save.mockImplementation((entity: Transaction) =>
            Promise.resolve(entity),
        );

        const result = await controller.update(mockTransaction.id, {
            amount: '75000.00',
            description: 'Makan siang + kopi',
        });

        expect(result.success).toBe(true);
        expect(result.data.amount).toBe('75000.00');
        expect(result.data.description).toBe('Makan siang + kopi');
    });

    it('should throw NotFoundException when transaction not found on remove', async () => {
        transactionsRepo.findOne.mockResolvedValue(null);

        await expect(service.remove(mockTransaction.id)).rejects.toThrow(
            NotFoundException,
        );
    });
});
