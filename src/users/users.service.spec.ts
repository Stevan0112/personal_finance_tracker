import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { vi } from 'vitest';

import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { User } from './entities/user.entity.js';

describe('UsersModule', () => {
    let service: UsersService;
    let controller: UsersController;

    const mockUser = {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Budi Santoso',
        email: 'budi@example.com',
        password: 'hashed-password',
        createdAt: new Date(),
        updatedAt: new Date(),
    } as User;

    const usersRepo = {
        create: vi.fn(),
        save: vi.fn(),
        find: vi.fn(),
        findOne: vi.fn(),
        remove: vi.fn(),
    };

    beforeEach(async () => {
        vi.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            controllers: [UsersController],
            providers: [
                UsersService,
                {
                    provide: getRepositoryToken(User),
                    useValue: usersRepo,
                },
            ],
        }).compile();

        service = module.get<UsersService>(UsersService);
        controller = module.get<UsersController>(UsersController);
    });

    it('should create a user with hashed password and omit password in response', async () => {
        usersRepo.findOne.mockResolvedValue(null);
        usersRepo.create.mockImplementation((data: Partial<User>) =>
            Object.assign(new User(), mockUser, data),
        );
        usersRepo.save.mockImplementation((entity: User) =>
            Promise.resolve(entity),
        );

        const result = await controller.create({
            name: 'Budi Santoso',
            email: 'budi@example.com',
            password: 'password123',
        });

        expect(result.success).toBe(true);
        expect(result.data.email).toBe('budi@example.com');
        expect('password' in result.data).toBe(false);
    });

    it('should throw ConflictException when email already exists', async () => {
        usersRepo.findOne.mockResolvedValue(mockUser);

        await expect(
            service.create({
                name: 'Budi',
                email: 'budi@example.com',
                password: 'password123',
            }),
        ).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException when user does not exist', async () => {
        usersRepo.findOne.mockResolvedValue(null);

        await expect(service.findOne(mockUser.id)).rejects.toThrow(
            NotFoundException,
        );
    });

    it('should throw ConflictException when deleting user with existing relations', async () => {
        usersRepo.findOne.mockResolvedValue(mockUser);
        const fkError = new QueryFailedError('DELETE', [], {
            code: '23503',
        } as unknown as Error);
        usersRepo.remove.mockRejectedValue(fkError);

        await expect(service.remove(mockUser.id)).rejects.toThrow(
            ConflictException,
        );
    });
});
