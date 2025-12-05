import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://localhost:8000';

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Proxy API requests to Python backend
  app.use('/api', async (req: Request, res: Response) => {
    try {
      const url = `${PYTHON_BACKEND_URL}/api${req.url}`;
      
      const options: RequestInit = {
        method: req.method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        options.body = JSON.stringify(req.body);
      }

      const response = await fetch(url, options);
      const data = await response.json();
      
      res.status(response.status).json(data);
    } catch (error) {
      console.error('Backend proxy error:', error);
      res.status(503).json({ 
        error: 'Backend service unavailable',
        message: 'Python backend is not running. Start it with: cd backend && python app.py'
      });
    }
  });

  return httpServer;
}
