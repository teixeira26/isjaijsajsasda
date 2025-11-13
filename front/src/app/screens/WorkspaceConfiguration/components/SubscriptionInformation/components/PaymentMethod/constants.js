import { ReactComponent as VisaLogo } from '#assets/cardLogos/visa.svg';
import { ReactComponent as MastercardLogo } from '#assets/cardLogos/mastercard.svg';
import { ReactComponent as AmexLogo } from '#assets/cardLogos/amex.svg';
import { ReactComponent as CabalLogo } from '#assets/cardLogos/cabal.svg';
import { ReactComponent as ArgencardLogo } from '#assets/cardLogos/argencard.svg';
import { ReactComponent as NaranjaLogo } from '#assets/cardLogos/naranja.svg';
import { ReactComponent as DinersLogo } from '#assets/cardLogos/diner.svg';
import { ReactComponent as CmrLogo } from '#assets/cardLogos/cmr.svg';
import { ReactComponent as CencosudLogo } from '#assets/cardLogos/cencosud.svg';
import { ReactComponent as MaestroLogo } from '#assets/cardLogos/maestro.svg';
import { ReactComponent as PagoFacilLogo } from '#assets/cardLogos/pagofacil.svg';
import { ReactComponent as RapipagoLogo } from '#assets/cardLogos/rapipago.svg';

export const PAYMENT_METHODS = {
  AMEX: 'amex',
  DEBCABAL: 'debcabal',
  TARSHOP: 'tarshop',
  ARGENCARD: 'argencard',
  DEBMASTER: 'debmaster',
  NARANJA: 'naranja',
  DINERS: 'diners',
  CMR: 'cmr',
  CENCOSUD: 'cencosud',
  MAESTRO: 'maestro',
  DEBVISA: 'debvisa',
  VISA: 'visa',
  MASTER: 'master',
  CABAL: 'cabal',
  PAGOFACIL: 'pagofacil',
  RAPIPAGO: 'rapipago'
};

export const PAYMENT_METHODS_ICONS = {
  [PAYMENT_METHODS.VISA]: VisaLogo,
  [PAYMENT_METHODS.DEBVISA]: VisaLogo,
  [PAYMENT_METHODS.MASTER]: MastercardLogo,
  [PAYMENT_METHODS.DEBMASTER]: MastercardLogo,
  [PAYMENT_METHODS.AMEX]: AmexLogo,
  [PAYMENT_METHODS.CABAL]: CabalLogo,
  [PAYMENT_METHODS.DEBCABAL]: CabalLogo,
  [PAYMENT_METHODS.ARGENCARD]: ArgencardLogo,
  [PAYMENT_METHODS.NARANJA]: NaranjaLogo,
  [PAYMENT_METHODS.DINERS]: DinersLogo,
  [PAYMENT_METHODS.CMR]: CmrLogo,
  [PAYMENT_METHODS.CENCOSUD]: CencosudLogo,
  [PAYMENT_METHODS.MAESTRO]: MaestroLogo,
  [PAYMENT_METHODS.PAGOFACIL]: PagoFacilLogo,
  [PAYMENT_METHODS.RAPIPAGO]: RapipagoLogo
};
