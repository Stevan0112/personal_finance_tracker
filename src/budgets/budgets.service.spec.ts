import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { vi } from 'vitest';

import { BudgetsService } from './budgets.service.js';
import { BudgetsController } from './budgets.controller.js';
import { Budget } from './entities/budget.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Category } from '../categories/entities/category.entity.js';
import { Transaction } from '../transactions/entities/transaction.entity.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';

describe('BudgetsModule', () => {
    let service: BudgetsService;
    let controller: BudgetsController;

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

    const mockCategory = {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Makanan',
        type: TransactionType.EXPENSE,
        description: 'Makan bulanan',
        user: mockUser,
        createdAt: new Date(),
        updatedAt: new Date(),
    } as Category;

    const mockBudget = {
        id: '44444444-4444-4444-8444-444444444444',
        name: 'Budget Makan Desember',
        amount: '2000000.00',
        periodStart: new Date('2026-12-01'),
        periodEnd: new Date('2026-12-31'),
        user: mockUser,
        category: mockCategory,
        createdAt: new Date(),
        updatedAt: new Date(),
    } as Budget;

    const mockQueryBuilder = {
        leftJoin: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        addSelect: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        andWhere: vi.fn().mockReturnThis(),
        getRawOne: vi.fn(),
    };

    const budgetsRepo = {
        create: vi.fn(),
        save: vi.fn(),
        find: vi.fn(),
        findOne: vi.fn(),
        remove: vi.fn(),
    };

    const usersRepo = {
        findOne: vi.fn(),
    };

    const categoriesRepo = {
        findOne: vi.fn(),
    };

    const transactionsRepo = {
        createQueryBuilder: vi.fn(() => mockQueryBuilder),
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [BudgetsController],
            providers: [
                BudgetsService,
                {
                    provide: getRepositoryToken(Budget),
                    useValue: budgetsRepo,
                },
                {
                    provide: getRepositoryToken(User),
                    useValue: usersRepo,
                },
                {
                    provide: getRepositoryToken(Category),
                    useValue: categoriesRepo,
                },
                {
                    provide: getRepositoryToken(Transaction),
                    useValue: transactionsRepo,
                },
            ],
        }).compile();

        service = module.get<BudgetsService>(BudgetsService);
        controller = module.get<BudgetsController>(BudgetsController);
    });

    it('should create a budget with category', async () => {
        usersRepo.findOne.mockResolvedValue(mockUser);
        categoriesRepo.findOne.mockResolvedValue(mockCategory);
        budgetsRepo.create.mockReturnValue(mockBudget);
        budgetsRepo.save.mockResolvedValue(mockBudget);

        const result = await controller.create({
            name: 'Budget Makan Desember',
            amount: '2000000.00',
            periodStart: '2026-12-01',
            periodEnd: '2026-12-31',
            userId: mockUser.id,
            categoryId: mockCategory.id,
        });

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(mockBudget.id);
        expect('password' in (result.data.user ?? {})).toBe(false);
    });

    it('should reject budget when periodEnd is before periodStart', async () => {
        await expect(
            service.create({
                name: 'Budget Invalid',
                amount: '100000.00',
                periodStart: '2026-12-31',
                periodEnd: '2026-12-01',
                userId: mockUser.id,
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('should reject budget when amount is <= 0', async () => {
        await expect(
            service.create({
                name: 'Budget Nol',
                amount: '0',
                periodStart: '2026-12-01',
                periodEnd: '2026-12-31',
                userId: mockUser.id,
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('should reject budget when category belongs to a different user', async () => {
        usersRepo.findOne.mockResolvedValue(mockUser);
        categoriesRepo.findOne.mockResolvedValue(
            Object.assign(new Category(), mockCategory, { user: otherUser }),
        );

        await expect(
            service.create({
                name: 'Budget Salah User',
                amount: '500000.00',
                periodStart: '2026-12-01',
                periodEnd: '2026-12-31',
                userId: mockUser.id,
                categoryId: mockCategory.id,
            }),
        ).rejects.toThrow(BadRequestException);
    });

    it('should calculate budget realization with ON_TRACK status', async () => {
        budgetsRepo.findOne.mockResolvedValue(mockBudget);
        mockQueryBuilder.getRawOne.mockResolvedValue({
            total: '750000.00',
            count: '4',
        });

        const result = await controller.getRealization(mockBudget.id);

        expect(result.success).toBe(true);
        expect(result.data.budgetAmount).toBe('2000000.00');
        expect(result.data.realizedAmount).toBe('750000.00');
        expect(result.data.remainingAmount).toBe('1250000.00');
        expect(result.data.percentageUsed).toBe(37.5);
        expect(result.data.transactionCount).toBe(4);
        expect(result.data.isOverBudget).toBe(false);
        expect(result.data.status).toBe('ON_TRACK');
    });

    it('should mark budget realization as EXCEEDED when realizedAmount exceeds budgetAmount', async () => {
        budgetsRepo.find.mockResolvedValue([mockBudget]);
        mockQueryBuilder.getRawOne.mockResolvedValue({
            total: '2500000.00',
            count: '10',
        });

        const result = await controller.getAllRealizations(mockUser.id);

        expect(result.success).toBe(true);
        expect(result.data).toHaveLength(1);
        expect(result.data[0].remainingAmount).toBe('-500000.00');
        expect(result.data[0].percentageUsed).toBe(125);
        expect(result.data[0].isOverBudget).toBe(true);
        expect(result.data[0].status).toBe('EXCEEDED');
    });

    it('should allow clearing category on update with null', async () => {
        const budgetCopy = Object.assign(new Budget(), mockBudget);
        budgetsRepo.findOne.mockResolvedValue(budgetCopy);
        budgetsRepo.save.mockImplementation((entity: Budget) =>
            Promise.resolve(entity),
        );

        const result = await controller.update(mockBudget.id, {
            categoryId: null,
        });

        expect(result.success).toBe(true);
        expect(result.data.category).toBeNull();
    });

    it('should throw NotFoundException when removing non-existent budget', async () => {
        budgetsRepo.findOne.mockResolvedValue(null);

        await expect(service.remove(mockBudget.id)).rejects.toThrow(
            NotFoundException,
        );
    });
});
