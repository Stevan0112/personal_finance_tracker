import { Module } from '@nestjs/common';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { UsersService } from './users/users.service.js';
import { UsersController } from './users/users.controller.js';
import { UsersModule } from './users/users.module.js';

import { AccountsService } from './accounts/accounts.service.js';
import { AccountsController } from './accounts/accounts.controller.js';
import { AccountsModule } from './accounts/accounts.module.js';

import { CategoriesService } from './categories/categories.service.js';
import { CategoriesController } from './categories/categories.controller.js';
import { CategoriesModule } from './categories/categories.module.js';

import { TransactionsService } from './transactions/transactions.service.js';
import { TransactionsController } from './transactions/transactions.controller.js';
import { TransactionsModule } from './transactions/transactions.module.js';

import { BudgetsService } from './budgets/budgets.service.js';
import { BudgetsController } from './budgets/budgets.controller.js';
import { BudgetsModule } from './budgets/budgets.module.js';

@Module({
  imports: [UsersModule, AccountsModule, CategoriesModule, TransactionsModule, BudgetsModule],
  controllers: [AppController, UsersController, AccountsController, CategoriesController, TransactionsController, BudgetsController],
  providers: [AppService, UsersService, AccountsService, CategoriesService, TransactionsService, BudgetsService],
})
export class AppModule {}