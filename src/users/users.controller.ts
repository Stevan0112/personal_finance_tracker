import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    Patch,
    Delete,
    ParseUUIDPipe,
} from '@nestjs/common';

import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    // POST /users
    @Post()
    async create(@Body() createUserDto: CreateUserDto) {
        return {
            success: true,
            message: 'User berhasil dibuat',
            data: await this.usersService.create(createUserDto),
        };
    }

    // GET /users
    @Get()
    async findAll() {
        return {
            success: true,
            message: 'Data user berhasil diambil',
            data: await this.usersService.findAll(),
        };
    }

    // GET /users/:id
    @Get(':id')
    async findOne(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Data user berhasil ditemukan',
            data: await this.usersService.findOne(id),
        };
    }

    // PATCH /users/:id
    @Patch(':id')
    async update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateUserDto: UpdateUserDto,
    ) {
        return {
            success: true,
            message: 'User berhasil diperbarui',
            data: await this.usersService.update(id, updateUserDto),
        };
    }

    // DELETE /users/:id
    @Delete(':id')
    async remove(@Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'User berhasil dihapus',
            data: await this.usersService.remove(id),
        };
    }
}
