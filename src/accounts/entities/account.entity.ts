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
import { AccountType } from '../../common/enums/account-type.enum.js';

@Entity('accounts')
export class Account {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    name: string;

    @Column({
        type: 'enum',
        enum: AccountType,
        default: AccountType.CASH,
    })
    type: AccountType;

    @Column({
        type: 'decimal',
        precision: 15,
        scale: 2,
        default: '0.00',
    })
    openingBalance: string;

    @Column({ type: 'varchar', length: 3, default: 'IDR' })
    currency: string;

    @Column({ type: 'boolean', default: true })
    isActive: boolean;

    // Many Accounts belong to One User
    @ManyToOne(() => User, (user) => user.accounts, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'userId' })
    user: Relation<User>;

    // One Account has many Transactions
    @OneToMany(() => Transaction, (transaction) => transaction.account)
    transactions: Relation<Transaction[]>;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}