import getRunnerEnvironment from '../get-runner-environment';
import adminPage from '../pageobjects/admin.page';

const REDIRECT_TIMEOUT = 30_000;

class LoginRobot {
  /**
   * Finishes on the admin page.
   */
  async loginFromEnvironmentVariables() {
    const runnerEnvironment = getRunnerEnvironment();

    await adminPage.open();

    const usernameInput = $('input#username');
    await usernameInput.waitForExist({ timeout: REDIRECT_TIMEOUT });
    await usernameInput.setValue(runnerEnvironment.E2E_auth0TestUsername);
    await $('input#password').setValue(runnerEnvironment.E2E_auth0TestPassword);
    await $('button[value=default], button[type=submit]').click();

    await adminPage.self.waitForDisplayed({ timeout: REDIRECT_TIMEOUT });
  }
}
export default new LoginRobot();
