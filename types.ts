
export interface Model {
  id: 'AID-1030' | 'AID-504444' | 'AID-588855';
  name: string;
  description: string;
  features: number;
  modelType: string;
  requiredDescriptors: string[];
}

export interface Prediction {
  row: number;
  identifier: string;
  value: 0 | 1;
}

export type DataRow = Record<string, string | number>;
