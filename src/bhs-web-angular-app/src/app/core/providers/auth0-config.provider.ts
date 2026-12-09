import { EnvironmentProviders, inject, makeEnvironmentProviders, provideAppInitializer } from '@angular/core';
import { AuthClientConfig, AuthConfig } from '@auth0/auth0-angular';
import { APP_ENVIRONMENT } from 'src/environments';

/**
 * Initialize our config for Auth0.
 */
export function provideBhsAuth0Config(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAppInitializer(() => {
      const environment = inject(APP_ENVIRONMENT);
      const config = inject(AuthClientConfig);

      if (!environment.auth0) {
        console.error('Auth0 config not provided via app environment. Authentication will not work.');
      }

      const baseConfig: AuthConfig = environment.auth0 ?? {
        domain: '',
        clientId: '',
      };

      baseConfig.authorizationParams = Object.assign({
        redirect_uri: globalThis.location.origin,
      }, baseConfig.authorizationParams);

      config.set({
        ...baseConfig,
        // Need to use local storage instead of in-memory login due to some browsers' privacy features.
        useRefreshTokens: true,
        cacheLocation: 'localstorage',
        // Specify which backend routes need auth.
        httpInterceptor: {
          allowedList: [
            {
              uri: '/api/blog/posts',
              httpMethod: 'POST',
            },
            {
              uri: '/api/blog/posts/*',
              httpMethod: 'PUT',
            },
            {
              uri: '/api/blog/posts/*',
              httpMethod: 'DELETE',
            },
            {
              uri: '/api/museum/schedule',
              httpMethod: 'PUT',
            },
            {
              uri: '/api/banners/history',
              httpMethod: 'GET',
            },
            {
              uri: '/api/banners',
              httpMethod: 'POST',
            },
            {
              uri: '/api/banners/*',
              httpMethod: 'DELETE',
            },
            {
              uri: '/api/leadership/officers',
              httpMethod: 'PUT',
            },
            {
              uri: '/api/leadership/offices',
              httpMethod: 'POST',
            },
            {
              uri: '/api/leadership/offices/*',
              httpMethod: 'DELETE',
            },
            {
              uri: '/api/leadership/directors',
              httpMethod: 'POST',
            },
            {
              uri: '/api/leadership/directors/*',
              httpMethod: 'DELETE',
            },
          ],
        },
      });
    }),
  ]);
}
