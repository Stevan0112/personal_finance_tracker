import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    JoinColumn,
    type Relation,
} from 'typeorm';

import { User } from '../../users/entities/user.entity.js';
import { Transaction } from '../../transactions/entities/transaction.entity.js';
import { Budget } from '../../budgets/entities/budget.entity.js';
import { TransactionType } from '../../common/enums/transaction-type.enum.js';

@Entity('categories')
export class Category {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    name: string;

    @Column({
        type: 'enum',
        enum: TransactionType,
    })
    type: TransactionType;

    @Column({ type: 'text', nullable: true })
    description: string;

    // Many Categories belong to One User
    @ManyToOne(() => User, (user) => user.categories, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'userId' })
    user: Relation<User>;

    // One Category can be used by many Transactions
    @OneToMany(() => Transaction, (transaction) => transaction.category)
    transactions: Relation<Transaction[]>;

    // One Category can be associated with many Budgets
    @OneToMany(() => Budget, (budget) => budget.category)
    budgets: Relation<Budget[]>;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}