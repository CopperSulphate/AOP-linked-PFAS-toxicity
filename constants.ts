
import { Model } from './types';

export const MODELS: Model[] = [
  {
    id: 'AID-1030',
    name: 'AID-1030',
    description: 'ALDH1A1 Inhibition',
    features: 27,
    modelType: 'Gradient Boosting',
    requiredDescriptors: ['B06(C-S)', 'B01(C-S)', 'B07(C-S)', 'nHM', 'F01(C-S)', 'B02(C-S)', 'B08(C-S)', 'F04(C-S)', 'B02(N-S)', 'T(S..F)', 'F06(C-S)', 'F05(C-S)', 'B06(F-F)', 'B07(O-F)', 'MaxssO', 'B04(N-S)', 'F02(N-S)', 'F07(C-S)', 'S-107', 'B04(O-O)', 'B03(C-O)', 'B02(N-N)', 'B06(N-N)', 'B03(N-N)', 'B02(N-O)', 'B06(O-F)', 'B10(O-F)'],
  },
  {
    id: 'AID-504444',
    name: 'AID-504444',
    description: 'Pulmonary Fibrosis',
    features: 26,
    modelType: 'Random Forest',
    requiredDescriptors: ['nR10', 'MaxssO', 'B02(C-S)', 'B03(N-O)', 'B07(C-S)', 'B01(C-S)', 'B09(O-F)', 'B06(N-O)', 'B06(C-S)', 'O-060', 'B03(O-F)', 'NssO', 'B04(N-O)', 'B08(O-F)', 'F01(C-S)', 'nHM', 'B02(N-S)', 'B10(C-C)', 'S-107', 'B04(N-N)', 'NaaaC', 'C-044', 'T(S..F)', 'B06(N-N)', 'nR06', 'B03(N-F)'],
  },
  {
    id: 'AID-588855',
    name: 'AID-588855',
    description: 'Lung Cancer & Fibrosis',
    features: 24,
    modelType: 'Support Vector',
    requiredDescriptors: ['nCb-', 'B03(N-F)', 'B06(C-S)', 'B01(C-S)', 'B07(C-S)', 'nHM', 'B02(C-S)', 'B08(C-S)', 'B10(C-F)', 'B10(C-C)', 'B07(O-F)', 'MaxsOH', 'nCar', 'B05(O-F)', 'B04(N-F)', 'C-025', 'B06(N-N)', 'B05(N-F)', 'B09(N-F)', 'nR06', 'B06(C-F)', 'NaasC', 'nCbH', 'minaasC'],
  },
];
