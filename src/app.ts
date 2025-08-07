import cors, { CorsOptions } from 'cors';
import { errorHandler } from './middlewares/error-handler';
import { createSocketServer } from './websocket/socket-server';
import { setupSocketHandlers } from './websocket/socket-handler';
import serverConfig from './config/server.config';
import express from 'express';
import routes from './routes/index.route';
import http from 'http';
import cookieParser from 'cookie-parser';

const app = express();
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const server = http.createServer(app);

// Websocket
export const io = createSocketServer(server);
setupSocketHandlers(io);

const allowedOrigins = serverConfig.allowedOrigins
  ? serverConfig.allowedOrigins.split(',')
  : ['http://localhost:3000'];

const corsOptions: CorsOptions = {
  origin: (
    origin: string | undefined,
    callback: (error: Error | null, allow?: boolean) => void
  ) => {
    if (allowedOrigins.includes(origin || '') || !origin) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
};

app.use(cors(corsOptions));

// ROUTES
routes(app);

// ERROR HANDLER
app.use(errorHandler);

export default server;
