// app/models/base_enhanced_model.ts
import { DateTime } from 'luxon';
import { BaseModel, beforeCreate, column, SnakeCaseNamingStrategy } from '@adonisjs/lucid/orm';
import type { ModelAttributes } from '@adonisjs/lucid/types/model';
import string from '@adonisjs/core/helpers/string';
import app from '@adonisjs/core/services/app';
import CommonHelper from '#helpers/common';

export type BaseEnhancedModelType = typeof BaseEnhancedModel;
type ModelValidationType = 'Create' | 'Update';

export default class BaseEnhancedModel extends BaseModel {
  static selfAssignPrimaryKey = true;

  static namingStrategy = new SnakeCaseNamingStrategy();

  @column({ isPrimary: true })
  declare id: string;

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime;

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime;

  get disableIdGeneration(): boolean {
    return false;
  }

  generateUniqueId(length = 20): string {
    return CommonHelper.uniqueString(length);
  }

  @beforeCreate()
  static async generateId(model: BaseEnhancedModel): Promise<void> {
    if (model.disableIdGeneration) {
      return;
    }
    model.id ??= model.generateUniqueId();
  }

  static columnName<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    name: keyof MA,
  ): string {
    return this.$getColumn(name as string)?.columnName ?? (name as string);
  }

  static queryColumn<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    name: keyof MA,
    prefix?: string,
  ): string {
    prefix = prefix ?? this.table;
    return `${prefix}.${this.columnName(name)}`;
  }

  static async destroy(id: string): Promise<boolean> {
    const object = await this.find(id);
    if (object) {
      await object.delete();
      return true;
    }
    return false;
  }

  static async count<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    values?: Partial<MA>,
  ): Promise<number> {
    const query = this.query().count('* as total');
    if (values) {
      query.where(values as Record<string, unknown>);
    }
    const result = await query.firstOrFail();
    return Number(result.$extras.total);
  }

  static async findOne<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    values: Partial<MA>,
  ): Promise<InstanceType<M> | null> {
    return this.query()
      .where(values as Record<string, unknown>)
      .first() as Promise<InstanceType<M> | null>;
  }

  static async findAll<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    values: Partial<MA>,
  ): Promise<InstanceType<M>[]> {
    return this.query().where(values as Record<string, unknown>) as Promise<InstanceType<M>[]>;
  }

  static async deleteBy<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    values: Partial<MA>,
  ): Promise<number> {
    const models = await this.query().where(values as Record<string, unknown>);
    for (const model of models) {
      await model.delete();
    }
    return models.length;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private static async getValidator(type: ModelValidationType): Promise<any> {
    try {
      const fileName = string.snakeCase(`${this.name}${type}Validator`);
      const filePath = app.makePath(`app/validators/models/${fileName}.js`);
      const exportName = string.camelCase(`${this.name}${type}Validator`);
      const mod = await import(filePath);
      return mod[exportName] ?? mod.default;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if (['MODULE_NOT_FOUND', 'ERR_MODULE_NOT_FOUND'].includes(error.code)) {
        return undefined;
      }
      throw error;
    }
  }

  static async validateForCreate<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    values: Partial<MA>,
  ): Promise<Partial<MA>> {
    const validator = await this.getValidator('Create');
    if (validator) {
      return validator.validate(values) as Promise<Partial<MA>>;
    }
    return values;
  }

  static async validateForUpdate<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    values: Partial<MA>,
  ): Promise<Partial<MA>> {
    const validator = await this.getValidator('Update');
    if (validator) {
      return validator.validate(values) as Promise<Partial<MA>>;
    }
    return values;
  }

  static async validateCreate<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    values: Partial<MA>,
  ): Promise<InstanceType<M>> {
    values = await this.validateForCreate(values);
    return this.create(values) as Promise<InstanceType<M>>;
  }

  static async validateUpdate<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    id: string,
    values: Partial<MA>,
  ): Promise<InstanceType<M> | null> {
    const object = await this.find(id);
    if (!object) {
      return null;
    }
    values = await this.validateForUpdate(values);
    return object.merge(values).save() as Promise<InstanceType<M>>;
  }

  static async updateOneBy<M extends BaseEnhancedModelType, MA extends ModelAttributes<InstanceType<M>>>(
    this: M,
    where: Partial<MA>,
    values: Partial<MA>,
  ): Promise<InstanceType<M> | null> {
    const object = await this.findOne(where);
    if (!object) {
      return null;
    }
    values = (await this.validateForUpdate({
      ...values,
      id: object.$getAttribute('id'),
    })) as Partial<MA>;
    return object.merge(values).save() as Promise<InstanceType<M>>;
  }
}
