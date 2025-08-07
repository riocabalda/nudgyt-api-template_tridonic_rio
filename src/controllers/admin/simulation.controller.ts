import { TypedRequestParams } from 'zod-express-middleware';
import asyncWrapper from '../../helpers/async-wrapper';
import simulationService from '../../services/admin/simulation.service';
import createResponse from '../../utils/create-response';
import { GetSimulationResultsSchema } from '../../validations/admin/simulation.validation';

const getSimulationResults = asyncWrapper(
  async (
    req: TypedRequestParams<typeof GetSimulationResultsSchema>,
    res,
    next
  ) => {
    const { id } = req.params;

    const results = await simulationService.getSimulationResults(id);

    const response = createResponse({
      data: results
    });
    res.json(response);
  }
);

export default {
  getSimulationResults
};
