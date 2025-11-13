import { MONGO_KEYS } from '#constants/query';

export const getWitnessesNames = (witnessesData = []) =>
  witnessesData.map(witnessData => witnessData.nameAndSurname).join(', ');

export const mapJurisdictionOptions = jurisdictionOptions =>
  jurisdictionOptions.map(jurisdiction => ({
    label: jurisdiction.label,
    value: [jurisdiction.label.split(' ')[0]],
    dbKey: MONGO_KEYS.IN,
    labelClassName: '!overflow-hidden !overflow-ellipsis !whitespace-nowrap !m-0',
    containerClassName:
      'flex flex-row-reverse items-center justify-between rounded-xl border-neutral-300 border w-full gap-2 p-3 mt-2 cursor-pointer hover:bg-neutral-100'
  }));
