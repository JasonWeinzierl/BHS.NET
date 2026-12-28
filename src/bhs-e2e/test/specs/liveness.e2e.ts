import * as core from '@actions/core';
import { Agent, fetch } from 'undici';
import adminPage from '../pageobjects/admin.page';
import homePage from '../pageobjects/home.page';
import loginRobot from '../robots/login.robot';

const COLD_START_TIMEOUT = 60_000;

describe('liveness', () => {
  it('should pass the health check', async () => {
    if (!browser.options.baseUrl) {
      throw new Error('baseUrl is not set.');
    }

    const response = await fetch(browser.options.baseUrl + '/api/healthcheck/status', {
      dispatcher: new Agent({
        connect: {
          rejectUnauthorized: false,
        },
      }),
    });

    expect(response.status).toBe(200);

    const body = await response.text();

    expect(['Healthy', 'Degraded']).toContain(body);

    if (body === 'Degraded') {
      core.warning('The health check reports Degraded.');
    }
  }, COLD_START_TIMEOUT);

  it('should login and logout', async () => {
    await loginRobot.loginFromEnvironmentVariables();

    await adminPage.logoutLink.click();

    await expect(homePage.self).toBeDisplayed();
  });
});
