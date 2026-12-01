import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    type Relation,
} from 'typeorm';

import { Account } from '../../accounts/entities/account.entity.js';
import { Category } from '../../categories/entities/category.entity.js';
import { TransactionType } from '../../common/enums/transaction-type.enum.js';

@Entity('transactions')
export class Transaction {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => Account, (account) => account.transactions, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'accountId' })
    account: Relation<Account>;

    @ManyToOne(() => Category, (category) => category.transactions, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'categoryId' })
    category: Relation<Category>;

    @Column({
        type: 'enum',
        enum: TransactionType,
    })
    type: TransactionType;

    @Column({
        type: 'decimal',
        precision: 15,
        scale: 2,
    })
    amount: string;

    @Column({ type: 'timestamp' })
    transactionDate: Date;

    @Column({ type: 'text', nullable: true })
    description: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}