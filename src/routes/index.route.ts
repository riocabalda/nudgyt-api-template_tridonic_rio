import { Application } from 'express';
import createHttpError from 'http-errors';
import roles from '../constants/roles';
import authenticate from '../middlewares/authenticate';
import authorize from '../middlewares/authorize';
import adminCharacterRoute from './admin/character.route';
import adminSurveyRoute from './admin/survey.route';
import adminRequestRoute from './admin/request.route';
import adminScenarioRoute from './admin/scenario.route';
import adminSettingRoute from './admin/setting.route';
import adminSimulationRoute from './admin/simulation.route';
import adminTranscriptRoute from './admin/transcript.route';
import adminUserRoute from './admin/user.route';
import authRouter from './auth.route';
import learnerCharacterRoute from './learner/character.route';
import learnerSurveyRoute from './learner/survey.route';
import learnerRequestRoute from './learner/request.route';
import learnerScenarioRoute from './learner/scenario.route';
import learnerSimulationRoute from './learner/simulation.route';
import learnerTranscriptRoute from './learner/transcript.route';

const routes = (app: Application) => {
  // Common routes
  app.use(authenticate);

  // Auth routes
  app.use('/api/auth', authRouter);

  // Admin routes
  app.use(
    '/api/admin/users',
    authorize([roles.ADMIN, roles.SUPER_ADMIN]),
    adminUserRoute
  );
  app.use(
    '/api/admin/requests',
    authorize([roles.ADMIN, roles.SUPER_ADMIN]),
    adminRequestRoute
  );
  app.use(
    '/api/admin/surveys',
    authorize([roles.ADMIN, roles.SUPER_ADMIN]),
    adminSurveyRoute
  );
  app.use(
    '/api/admin/scenarios',
    authorize([roles.ADMIN, roles.SUPER_ADMIN]),
    adminScenarioRoute
  );
  app.use(
    '/api/admin/settings',
    authorize([roles.ADMIN, roles.SUPER_ADMIN]),
    adminSettingRoute
  );
  app.use(
    '/api/admin/simulations',
    authorize([roles.ADMIN, roles.SUPER_ADMIN]),
    adminSimulationRoute
  );
  app.use(
    '/api/admin/transcripts',
    authorize([roles.ADMIN, roles.SUPER_ADMIN]),
    adminTranscriptRoute
  );
  app.use(
    '/api/admin/characters',
    authorize([roles.ADMIN, roles.SUPER_ADMIN]),
    adminCharacterRoute
  );

  // Learner routes
  app.use(
    '/api/learner/requests',
    authorize([roles.LEARNER]),
    learnerRequestRoute
  );
  app.use(
    '/api/learner/surveys',
    authorize([roles.LEARNER]),
    learnerSurveyRoute
  );
  app.use(
    '/api/learner/scenarios',
    authorize([roles.LEARNER]),
    learnerScenarioRoute
  );
  app.use(
    '/api/learner/simulations',
    authorize([roles.LEARNER]),
    learnerSimulationRoute
  );
  app.use(
    '/api/learner/transcripts',
    authorize([roles.LEARNER]),
    learnerTranscriptRoute
  );
  app.use(
    '/api/learner/characters',
    authorize([roles.LEARNER]),
    learnerCharacterRoute
  );

  app.use((req, res, next) => {
    next(createHttpError.NotFound());
  });
};

export default routes;
