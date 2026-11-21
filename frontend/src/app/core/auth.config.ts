import { AuthConfig } from 'angular-oauth2-oidc';

export const API_URL = 'http://localhost:5178/api';

export const authConfig: AuthConfig = {
  issuer: 'http://localhost:8080/realms/billetterie',
  clientId: 'billetterie-front',
  redirectUri: window.location.origin,
  responseType: 'code',          // Authorization Code + PKCE
  scope: 'openid profile email',
  requireHttps: false,           // dev seulement : Keycloak est en http
  showDebugInformation: true,    // à retirer plus tard
};