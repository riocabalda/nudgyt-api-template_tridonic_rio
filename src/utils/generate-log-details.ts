import { startCase } from 'lodash';
export const generateLogDetails = ({
  model,
  payload,
  action,
  type = 'id'
}: {
  model: string;
  payload: string;
  action: string;
  type?: string;
}): string => {
  return `${startCase(model)} with ${payload} ${type} is ${action}.`;
};
