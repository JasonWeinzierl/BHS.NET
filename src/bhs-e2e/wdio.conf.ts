import * as core from '@actions/core';
import { SimpleGitHubActionsSummaryReporter } from './test/wdio-reporters/simple-github-actions-summary-reporter';

const defaultRunnerEnvironment: Record<string, string> = {
  E2E_auth0Domain: 'dev-wz656qr7u8q11d84.us.auth0.com',
  E2E_auth0ClientId: 'MEQJ4p2Y10CLMRebfZAEV2o2zxJVNFk7',
  // These credentials do not work on any published app; this Auth0 tenant is for local development only.
  E2E_auth0TestUsername: 'noreply@beltonhistoricalsociety.org',
  E2E_auth0TestPassword: 'This password is fine to publish!',
};

export const config: WebdriverIO.Config = {
  specs: [
    './test/specs/**/*.ts',
  ],

  // This will be overridden by wdio --baseUrl=https://example.com
  baseUrl: 'https://localhost:4200', // When running locally, requires the backend api and mongo database to be running.

  maxInstances: 10,
  capabilities: [{
    browserName: 'chrome',
    'goog:chromeOptions': {
      // eslint-disable-next-line n/no-process-env
      binary: process.env['CHROME_PATH'],
      args: [
        'headless',
        'no-sandbox',
        'disable-dev-shm-usage',
        'window-size=1920,1080',
      ],
    },
    'wdio:chromedriverOptions': {
      // eslint-disable-next-line n/no-process-env
      binary: process.env['CHROMEDRIVER_PATH'],
    },
  }, {
    browserName: 'firefox',
    'moz:firefoxOptions': {
      args: [
        '-headless',
      ],
    },
  }, {
    browserName: 'safari',
  }, {
    browserName: 'edge',
    'ms:edgeOptions': {
      args: [
        'headless',
        'no-sandbox',
        'disable-dev-shm-usage',
        'window-size=1920,1080',
      ],
    },
  }],

  onPrepare(config, capabilities) {
    if (!core.platform.isMacOS && Array.isArray(capabilities)) {
      core.warning(`Safari is not available on ${core.platform.platform}. Removing Safari capabilities.`);
      const safariIndex = capabilities.findIndex(cap => 'browserName' in cap && cap.browserName === 'safari');
      capabilities.splice(safariIndex, 1);
    }

    config.runnerEnv = {};
    for (const key in defaultRunnerEnvironment) {
      // eslint-disable-next-line n/no-process-env
      if (process.env[key] === undefined) {
        config.runnerEnv[key] = defaultRunnerEnvironment[key];
      }
    }
  },

  logLevel: 'info',
  // eslint-disable-next-line n/no-process-env
  bail: Number(process.env['BAIL_COUNT'] ?? '0'),
  reporters: [
    'spec',
    SimpleGitHubActionsSummaryReporter,
  ],
  waitforTimeout: 10_000,

  framework: 'jasmine',
  jasmineOpts: {
    defaultTimeoutInterval: 120_000,
    stopOnSpecFailure: true,
    stopSpecOnExpectationFailure: true,
  },
};
