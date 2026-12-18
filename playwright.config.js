import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv'; 

// loading the environment variables 
dotenv.config(); 


export default defineConfig({
  testDir: './src',


  reporter: [
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
    ['html', {
      outputFolder: 'playwright-report',
      open: 'never',
    }],
  ],
 
  use: {

    baseURL: process.env.API_BASE_URL ,
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

  ], 
  
});

