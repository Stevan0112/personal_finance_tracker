import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import Joi from 'joi';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { UsersModule } from './users/users.module.js';
import { AccountsModule } from './accounts/accounts.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { TransactionsModule } from './transactions/transactions.module.js';
import { BudgetsModule } from './budgets/budgets.module.js';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            validationSchema: Joi.object({
                PORT: Joi.number().default(3000),
                DB_HOST: Joi.string().default('localhost'),
                DB_PORT: Joi.number().default(5432),
                DB_USERNAME: Joi.string().default('postgres'),
                DB_PASSWORD: Joi.string().required(),
                DB_NAME: Joi.string().default('my_finance_tracker'),
                DB_SYNCHRONIZE: Joi.boolean().default(true),
            }),
        }),
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                type: 'postgres',
                host: configService.get<string>('DB_HOST'),
                port: configService.get<number>('DB_PORT'),
                username: configService.get<string>('DB_USERNAME'),
                password: configService.get<string>('DB_PASSWORD'),
                database: configService.get<string>('DB_NAME'),
                autoLoadEntities: true,
                synchronize: configService.get<boolean>('DB_SYNCHRONIZE'),
            }),
        }),
        UsersModule,
        AccountsModule,
        CategoriesModule,
        TransactionsModule,
        BudgetsModule,
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule {}
