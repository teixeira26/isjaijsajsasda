import { MercadoPagoConfig } from 'mercadopago';

// eslint-disable-next-line import/no-mutable-exports
export let mercadoPagoClient = null;

export const initMercadoPago = () => {
  mercadoPagoClient = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
};
