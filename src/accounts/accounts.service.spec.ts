import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { vi } from 'vitest';

import { AccountsService } from './accounts.service.js';
import { AccountsController } from './accounts.controller.js';
import { Account } from './entities/account.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Transaction } from '../transactions/entities/transaction.entity.js';
import { AccountType } from '../common/enums/account-type.enum.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';

describe('AccountsModule', () => {
    let service: AccountsService;
    let controller: AccountsController;

    const mockUser = {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Budi',
        email: 'budi@example.com',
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

    const mockQueryBuilder = {
        leftJoin: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        addSelect: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        groupBy: vi.fn().mockReturnThis(),
        getRawMany: vi.fn(),
    };

    const accountsRepo = {
        create: vi.fn(),
        save: vi.fn(),
        find: vi.fn(),
        findOne: vi.fn(),
        remove: vi.fn(),
    };

    const usersRepo = {
        findOne: vi.fn(),
    };

    const transactionsRepo = {
        createQueryBuilder: vi.fn(() => mockQueryBuilder),
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [AccountsController],
            providers: [
                AccountsService,
                {
                    provide: getRepositoryToken(Account),
                    useValue: accountsRepo,
                },
                {
                    provide: getRepositoryToken(User),
                    useValue: usersRepo,
                },
                {
                    provide: getRepositoryToken(Transaction),
                    useValue: transactionsRepo,
                },
            ],
        }).compile();

        service = module.get<AccountsService>(AccountsService);
        controller = module.get<AccountsController>(AccountsController);
    });

    it('should create an account and strip user password', async () => {
        usersRepo.findOne.mockResolvedValue(mockUser);
        accountsRepo.create.mockReturnValue(mockAccount);
        accountsRepo.save.mockResolvedValue(mockAccount);

        const result = await controller.create({
            name: 'BCA Utama',
            type: AccountType.BANK,
            openingBalance: '1000000.00',
            currency: 'IDR',
            userId: mockUser.id,
        });

        expect(result.success).toBe(true);
        expect(result.data.id).toBe(mockAccount.id);
        expect(result.data.user).toBeDefined();
        expect('password' in (result.data.user ?? {})).toBe(false);
    });

    it('should throw NotFoundException when user does not exist on create', async () => {
        usersRepo.findOne.mockResolvedValue(null);

        await expect(
            service.create({
                name: 'Dompet',
                type: AccountType.CASH,
                userId: mockUser.id,
            }),
        ).rejects.toThrow(NotFoundException);
    });

    it('should return all accounts filtered by userId', async () => {
        accountsRepo.find.mockResolvedValue([mockAccount]);

        const result = await controller.findAll(mockUser.id);

        expect(result.success).toBe(true);
        expect(result.data).toHaveLength(1);
        expect(accountsRepo.find).toHaveBeenCalledWith({
            where: { user: { id: mockUser.id } },
            relations: { user: true },
            order: { createdAt: 'DESC' },
        });
    });

    it('should calculate account balance from opening balance and transactions', async () => {
        accountsRepo.findOne.mockResolvedValue(mockAccount);
        mockQueryBuilder.getRawMany.mockResolvedValue([
            { type: TransactionType.INCOME, total: '500000.00', count: '2' },
            { type: TransactionType.EXPENSE, total: '200000.00', count: '3' },
        ]);

        const result = await controller.getBalance(mockAccount.id);

        expect(result.success).toBe(true);
        expect(result.data.openingBalance).toBe('1000000.00');
        expect(result.data.totalIncome).toBe('500000.00');
        expect(result.data.totalExpense).toBe('200000.00');
        expect(result.data.currentBalance).toBe('1300000.00');
        expect(result.data.transactionCount).toBe(5);
    });

    it('should throw NotFoundException when account not found on findOne', async () => {
        accountsRepo.findOne.mockResolvedValue(null);

        await expect(service.findOne(mockAccount.id)).rejects.toThrow(
            NotFoundException,
        );
    });

    it('should update account fields', async () => {
        const accountCopy = Object.assign(new Account(), mockAccount);
        accountsRepo.findOne.mockResolvedValue(accountCopy);
        accountsRepo.save.mockImplementation((entity: Account) =>
            Promise.resolve(entity),
        );

        const result = await controller.update(mockAccount.id, {
            name: 'BCA Tabungan',
            isActive: false,
        });

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('BCA Tabungan');
        expect(result.data.isActive).toBe(false);
    });

    it('should remove account', async () => {
        accountsRepo.findOne.mockResolvedValue(mockAccount);
        accountsRepo.remove.mockResolvedValue(mockAccount);

        const result = await controller.remove(mockAccount.id);

        expect(result.success).toBe(true);
        expect(result.data.message).toBe('Account berhasil dihapus');
    });

    it('should throw ConflictException when removing account referenced by transactions', async () => {
        accountsRepo.findOne.mockResolvedValue(mockAccount);
        const fkError = new QueryFailedError('DELETE', [], {
            code: '23503',
        } as unknown as Error);
        accountsRepo.remove.mockRejectedValue(fkError);

        await expect(service.remove(mockAccount.id)).rejects.toThrow(
            ConflictException,
        );
    });
});
