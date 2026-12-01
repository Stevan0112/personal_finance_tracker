import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { vi } from 'vitest';

import { CategoriesService } from './categories.service.js';
import { CategoriesController } from './categories.controller.js';
import { Category } from './entities/category.entity.js';
import { User } from '../users/entities/user.entity.js';
import { TransactionType } from '../common/enums/transaction-type.enum.js';

describe('CategoriesModule', () => {
    let service: CategoriesService;
    let controller: CategoriesController;

    const mockUser = {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Budi',
        email: 'budi@example.com',
        password: 'hashed-secret-password',
        createdAt: new Date(),
        updatedAt: new Date(),
    } as User;

    const mockCategory = {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Makanan',
        type: TransactionType.EXPENSE,
        description: 'Pengeluaran makan harian',
        user: mockUser,
        createdAt: new Date(),
        updatedAt: new Date(),
    } as Category;

    const categoriesRepo = {
        create: vi.fn(),
        save: vi.fn(),
        find: vi.fn(),
        findOne: vi.fn(),
        remove: vi.fn(),
    };

    const usersRepo = {
        findOne: vi.fn(),
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [CategoriesController],
            providers: [
                CategoriesService,
                {
                    provide: getRepositoryToken(Category),
                    useValue: categoriesRepo,
                },
                {
                    provide: getRepositoryToken(User),
                    useValue: usersRepo,
                },
            ],
        }).compile();

        service = module.get<CategoriesService>(CategoriesService);
        controller = module.get<CategoriesController>(CategoriesController);
    });

    it('should create a category and strip user password', async () => {
        usersRepo.findOne.mockResolvedValue(mockUser);
        categoriesRepo.create.mockReturnValue(mockCategory);
        categoriesRepo.save.mockResolvedValue(mockCategory);

        const result = await controller.create({
            name: 'Makanan',
            type: TransactionType.EXPENSE,
            description: 'Pengeluaran makan harian',
            userId: mockUser.id,
        });

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('Makanan');
        expect('password' in (result.data.user ?? {})).toBe(false);
    });

    it('should throw NotFoundException when user does not exist on create', async () => {
        usersRepo.findOne.mockResolvedValue(null);

        await expect(
            service.create({
                name: 'Gaji',
                type: TransactionType.INCOME,
                userId: mockUser.id,
            }),
        ).rejects.toThrow(NotFoundException);
    });

    it('should filter categories by userId and type', async () => {
        categoriesRepo.find.mockResolvedValue([mockCategory]);

        const result = await controller.findAll(
            mockUser.id,
            TransactionType.EXPENSE,
        );

        expect(result.success).toBe(true);
        expect(result.data).toHaveLength(1);
        expect(categoriesRepo.find).toHaveBeenCalledWith({
            where: {
                user: { id: mockUser.id },
                type: TransactionType.EXPENSE,
            },
            relations: { user: true },
            order: { createdAt: 'DESC' },
        });
    });

    it('should update category fields', async () => {
        const categoryCopy = Object.assign(
            new Category(),
            mockCategory,
        );
        categoriesRepo.findOne.mockResolvedValue(categoryCopy);
        categoriesRepo.save.mockImplementation((entity: Category) =>
            Promise.resolve(entity),
        );

        const result = await controller.update(mockCategory.id, {
            name: 'Makanan & Minuman',
        });

        expect(result.success).toBe(true);
        expect(result.data.name).toBe('Makanan & Minuman');
    });

    it('should throw ConflictException when removing category in use', async () => {
        categoriesRepo.findOne.mockResolvedValue(mockCategory);
        const fkError = new QueryFailedError('DELETE', [], {
            code: '23503',
        } as unknown as Error);
        categoriesRepo.remove.mockRejectedValue(fkError);

        await expect(service.remove(mockCategory.id)).rejects.toThrow(
            ConflictException,
        );
    });
});
