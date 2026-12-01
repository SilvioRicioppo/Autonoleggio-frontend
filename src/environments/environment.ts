// Configurazione di PRODUZIONE (usata da `ng build`).
// Sostituisci questi valori con gli URL reali prima del deploy.
export const environment = {
  production: true,
  apiUrl: 'https://api.example.com/api/v1',
  keycloak: {
    url: 'https://auth.example.com',
    realm: 'autonoleggio',
    clientId: 'autonoleggio-frontend',
  },
};
