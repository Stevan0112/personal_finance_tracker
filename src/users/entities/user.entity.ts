import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
    type Relation,
} from 'typeorm';

import { Account } from '../../accounts/entities/account.entity.js';
import { Category } from '../../categories/entities/category.entity.js';
import { Budget } from '../../budgets/entities/budget.entity.js';

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    name: string;

    @Column({ type: 'varchar', length: 150, unique: true })
    email: string;

    @Column({ type: 'varchar', length: 255 })
    password: string;

    // One User has many Accounts
    @OneToMany(() => Account, (account) => account.user)
    accounts: Relation<Account[]>;

    // One User has many Categories
    @OneToMany(() => Category, (category) => category.user)
    categories: Relation<Category[]>;

    // One User has many Budgets
    @OneToMany(() => Budget, (budget) => budget.user)
    budgets: Relation<Budget[]>;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}