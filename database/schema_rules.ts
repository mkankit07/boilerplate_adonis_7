// database/schema_rules.ts
import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator';

const excludedColumn = { exclude: true } as unknown as NonNullable<SchemaRules['columns']>[string];

type SchemaRulesWithBaseClass = SchemaRules & {
  baseClass: {
    name: string;
    importPath: string;
    isDefaultImport: boolean;
  };
};

export default {
  baseClass: {
    name: 'BaseEnhancedModel',
    importPath: '#models/base_enhanced_model',
    isDefaultImport: true,
  },

  columns: {
    id: excludedColumn,
    createdAt: excludedColumn,
    updatedAt: excludedColumn,
  },
} satisfies SchemaRulesWithBaseClass;
