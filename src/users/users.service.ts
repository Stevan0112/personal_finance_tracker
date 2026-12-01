import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from './entities/user.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
    ) {}

    // Membuat User baru
    async create(createUserDto: CreateUserDto) {
        const existingUser = await this.usersRepository.findOne({
            where: { email: createUserDto.email },
        });

        if (existingUser) {
            throw new ConflictException('Email sudah digunakan');
        }

        const hashedPassword = await bcrypt.hash(
            createUserDto.password,
            10,
        );

        const user = this.usersRepository.create({
            name: createUserDto.name,
            email: createUserDto.email,
            password: hashedPassword,
        });

        const savedUser = await this.usersRepository.save(user);

        return this.removePassword(savedUser);
    }

    // Mengambil semua User
    async findAll() {
        const users = await this.usersRepository.find({
            order: { createdAt: 'DESC' },
        });

        return users.map((user) => this.removePassword(user));
    }

    // Mengambil User berdasarkan ID
    async findOne(id: string) {
        const user = await this.usersRepository.findOne({
            where: { id },
        });

        if (!user) {
            throw new NotFoundException('User tidak ditemukan');
        }

        return this.removePassword(user);
    }

    // Memperbarui User
    async update(id: string, updateUserDto: UpdateUserDto) {
        const user = await this.usersRepository.findOne({
            where: { id },
        });

        if (!user) {
            throw new NotFoundException('User tidak ditemukan');
        }

        if (updateUserDto.email) {
            const existingUser = await this.usersRepository.findOne({
                where: { email: updateUserDto.email },
            });

            if (existingUser && existingUser.id !== id) {
                throw new ConflictException('Email sudah digunakan');
            }
        }

        if (updateUserDto.name !== undefined) {
            user.name = updateUserDto.name;
        }
        if (updateUserDto.email !== undefined) {
            user.email = updateUserDto.email;
        }
        if (updateUserDto.password !== undefined) {
            user.password = await bcrypt.hash(updateUserDto.password, 10);
        }

        const updatedUser = await this.usersRepository.save(user);

        return this.removePassword(updatedUser);
    }

    // Menghapus User
    async remove(id: string) {
        const user = await this.usersRepository.findOne({
            where: { id },
        });

        if (!user) {
            throw new NotFoundException('User tidak ditemukan');
        }

        try {
            await this.usersRepository.remove(user);
        } catch (error) {
            if (this.isForeignKeyConstraintError(error)) {
                throw new ConflictException(
                    'User tidak dapat dihapus karena masih memiliki account, category, atau budget',
                );
            }
            throw error;
        }

        return {
            message: 'User berhasil dihapus',
        };
    }

    // Menghilangkan password dari response
    private removePassword(user: User) {
        const { password: _password, ...result } = user;
        return result;
    }

    private isForeignKeyConstraintError(error: unknown): boolean {
        if (!(error instanceof QueryFailedError)) {
            return false;
        }
        const driverError = error.driverError as { code?: string } | undefined;
        return driverError?.code === '23503';
    }
}