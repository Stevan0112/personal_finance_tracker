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

import { User } from '../../users/entities/user.entity.js';
import { Category } from '../../categories/entities/category.entity.js';

@Entity('budgets')
export class Budget {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    name: string;

    @Column({
        type: 'decimal',
        precision: 15,
        scale: 2,
    })
    amount: string;

    @Column({ type: 'date' })
    periodStart: Date;

    @Column({ type: 'date' })
    periodEnd: Date;

    // Many Budgets belong to One User
    @ManyToOne(() => User, (user) => user.budgets, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'userId' })
    user: Relation<User>;

    // A Budget can optionally belong to one Category
    @ManyToOne(() => Category, (category) => category.budgets, {
        nullable: true,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'categoryId' })
    category: Relation<Category> | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}